import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const rootDir = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => {
  let pkgVersion = '1.0.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(rootDir, 'package.json'), 'utf8')) as {
      version?: string;
    };
    if (pkg.version) pkgVersion = pkg.version;
  } catch {
    // fallback
  }
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const utcStamp = `${String(now.getUTCFullYear()).slice(2)}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}`;
  const buildId =
    (process.env.APP_BUILD_NUMBER || '').trim() ||
    (process.env.GITHUB_RUN_NUMBER ? `gh${process.env.GITHUB_RUN_NUMBER}` : utcStamp);
  const buildNumber = `${pkgVersion}-b${buildId}`;

  const githubRepo = (
    process.env.VITE_GITHUB_REPO ||
    process.env.GITHUB_REPOSITORY ||
    ''
  ).trim();
  const validGithubRepo =
    githubRepo && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(githubRepo) ? githubRepo : '';

  return {
    base: command === 'build' ? './' : '/',
    define: {
      __APP_VERSION__: JSON.stringify(pkgVersion),
      __APP_BUILD_NUMBER__: JSON.stringify(buildNumber),
      __APP_GITHUB_REPO__: JSON.stringify(validGithubRepo),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          if (fs.existsSync(distDir)) {
            const rawRunNo = (process.env.GITHUB_RUN_NUMBER || '').trim();
            const releaseTag = rawRunNo ? `v${pkgVersion}-b${rawRunNo}` : `v${pkgVersion}`;
            const versionPayload: Record<string, string> = {
              version: pkgVersion,
              buildNumber,
              builtAt: new Date().toISOString(),
              releaseTag,
            };
            if (validGithubRepo) {
              versionPayload.githubRepo = validGithubRepo;
              versionPayload.releaseUrl = `https://github.com/${validGithubRepo}/releases/latest`;
              if (rawRunNo) {
                versionPayload.apkUrl = `https://github.com/${validGithubRepo}/releases/download/${releaseTag}/MY-SMART-SCHOOL.apk`;
                versionPayload.exeUrl = `https://github.com/${validGithubRepo}/releases/download/${releaseTag}/MY-SMART-SCHOOL-Setup-${pkgVersion}-b${rawRunNo}.exe`;
              }
            }
            fs.writeFileSync(
              path.resolve(distDir, 'version.json'),
              JSON.stringify(versionPayload, null, 2),
              'utf8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
      dedupe: ['react', 'react-dom', 'react-is'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-is',
        'lucide-react',
        'recharts',
        'mathjs',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
        'pdfjs-dist/legacy/build/pdf.mjs',
        'tesseract.js',
      ],
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      reportCompressedSize: false,
      cssCodeSplit: true,
      assetsInlineLimit: 4096,
      chunkSizeWarningLimit: 500,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|react-is|scheduler)[\\/]/,
                priority: 40,
              },
              {
                name: 'vendor-pdfjs',
                test: /[\\/]node_modules[\\/]pdfjs-dist[\\/]/,
                priority: 35,
              },
              {
                name: 'vendor-recharts',
                test: /[\\/]node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal\.js-light|internmap|robust-predicates)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-tesseract',
                test: /[\\/]node_modules[\\/](tesseract\.js|tesseract\.js-core)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-motion',
                test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
                priority: 15,
              },
              {
                name: 'vendor-misc',
                test: /[\\/]node_modules[\\/]/,
                priority: 10,
              },
              {
                name: 'curriculum-data',
                test: /[\\/]src[\\/]lib[\\/](nepalCdcGrade1Data|starterCurriculum|dictionaryData|urduQaidaData)\./,
                priority: 12,
              },
              {
                name: 'pdf-engine',
                test: /[\\/]src[\\/]lib[\\/](pdfProcessor|pdfGenerator|pdfReportGenerator|smartBookEngine|preetiToUnicode)\./,
                priority: 11,
              },
            ],
          },
        },
      },
    },
    server: {
      hmr: false,
      ws: false as const,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

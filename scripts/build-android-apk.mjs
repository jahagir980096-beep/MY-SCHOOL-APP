import { execFileSync, execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = PKG.version || '1.0.9';
const JAVA_HOME = process.env.JAVA_HOME || '/opt/jdk-21';
const ANDROID_HOME = process.env.ANDROID_HOME || '/opt/android-sdk';
const BUILD_TOOLS = path.join(ANDROID_HOME, 'build-tools', '35.0.0');
const ANDROID_JAR = path.join(ANDROID_HOME, 'platforms', 'android-35', 'android.jar');

const JAVAC = path.join(JAVA_HOME, 'bin', 'javac');
const JAVA = path.join(JAVA_HOME, 'bin', 'java');
const KEYTOOL = path.join(JAVA_HOME, 'bin', 'keytool');
const AAPT2 = path.join(BUILD_TOOLS, 'aapt2');
const D8 = path.join(BUILD_TOOLS, 'd8');
const ZIPALIGN = path.join(BUILD_TOOLS, 'zipalign');
const APKSIGNER = path.join(BUILD_TOOLS, 'apksigner');

const WORK_DIR = '/tmp/mss-android-apk-build';
const RES_WORK = path.join(WORK_DIR, 'res');
const COMPILED_RES = path.join(WORK_DIR, 'compiled-res');
const GEN_JAVA = path.join(WORK_DIR, 'gen');
const CLASSES_DIR = path.join(WORK_DIR, 'classes');
const DEX_DIR = path.join(WORK_DIR, 'dex');
const ASSETS_DIR = path.join(WORK_DIR, 'assets');
const PUBLIC_ASSETS_DIR = path.join(ASSETS_DIR, 'public');
const RELEASE_DIR = path.join(ROOT, 'release');
const APK_NAME = `MY-SMART-SCHOOL-v${VERSION}.apk`;
const FINAL_APK = path.join(RELEASE_DIR, APK_NAME);

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: {
      ...process.env,
      JAVA_HOME,
      ANDROID_HOME,
      PATH: `${path.join(JAVA_HOME, 'bin')}:${BUILD_TOOLS}:${process.env.PATH || ''}`,
    },
    ...opts,
  });
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function walkFiles(dir, extFilter) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, extFilter));
    } else if (!extFilter || entry.name.endsWith(extFilter)) {
      out.push(full);
    }
  }
  return out;
}

console.log(`=== MY SMART SCHOOL — Native Android APK Builder (v${VERSION}) ===`);

for (const tool of [JAVAC, JAVA, KEYTOOL, AAPT2, D8, ZIPALIGN, APKSIGNER, ANDROID_JAR]) {
  if (!fs.existsSync(tool)) {
    throw new Error(`Missing required Android SDK / JDK tool: ${tool}`);
  }
}

// 1. Build latest web bundle
console.log('==> Step 1: Building production web bundle (vite build)...');
execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });

// 2. Prepare clean build workspace
fs.rmSync(WORK_DIR, { recursive: true, force: true });
fs.mkdirSync(RES_WORK, { recursive: true });
fs.mkdirSync(COMPILED_RES, { recursive: true });
fs.mkdirSync(GEN_JAVA, { recursive: true });
fs.mkdirSync(CLASSES_DIR, { recursive: true });
fs.mkdirSync(DEX_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_ASSETS_DIR, { recursive: true });
fs.mkdirSync(RELEASE_DIR, { recursive: true });

// 3. Copy resources & generate crisp launcher icons from public/pwa-512x512.png
console.log('==> Step 2: Generating Android mipmap launcher icons & bundling web assets...');
copyDirRecursive(path.join(ROOT, 'android-mobile', 'res'), RES_WORK);

const genIconJava = path.join(WORK_DIR, 'GenIcons.java');
fs.writeFileSync(
  genIconJava,
  `import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class GenIcons {
  static BufferedImage resize(BufferedImage src, int w, int h, boolean circle) {
    BufferedImage dst = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
    Graphics2D g = dst.createGraphics();
    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
    g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
    g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
    if (circle) g.setClip(new Ellipse2D.Double(0, 0, w, h));
    g.drawImage(src, 0, 0, w, h, null);
    g.dispose();
    return dst;
  }
  public static void main(String[] args) throws Exception {
    BufferedImage src = ImageIO.read(new File(args[0]));
    String resRoot = args[1];
    Object[][] specs = {
      {"mipmap-mdpi", 48},
      {"mipmap-hdpi", 72},
      {"mipmap-xhdpi", 96},
      {"mipmap-xxhdpi", 144},
      {"mipmap-xxxhdpi", 192}
    };
    for (Object[] s : specs) {
      File dir = new File(resRoot, (String) s[0]);
      dir.mkdirs();
      int sz = (Integer) s[1];
      ImageIO.write(resize(src, sz, sz, false), "png", new File(dir, "ic_launcher.png"));
      ImageIO.write(resize(src, sz, sz, true), "png", new File(dir, "ic_launcher_round.png"));
    }
  }
}
`
);
run(JAVA, [genIconJava, path.join(ROOT, 'public', 'pwa-512x512.png'), RES_WORK]);

// Copy dist/ into assets/public/ and optimize duplicate Windows-only icons
copyDirRecursive(path.join(ROOT, 'dist'), PUBLIC_ASSETS_DIR);
fs.copyFileSync(
  path.join(ROOT, 'public', 'pwa-512x512.png'),
  path.join(PUBLIC_ASSETS_DIR, 'my-smart-school-logo.png')
);
for (const skip of ['icon.ico', 'pwa-maskable-512x512.png', 'src']) {
  const p = path.join(PUBLIC_ASSETS_DIR, skip);
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

// Export all 44 verified Nepal CDC PDF textbooks + manifests + unified offline catalog into assets/
console.log('==> Step 2b: Bundling all 44 verified Nepal CDC PDF textbooks (Class 1–10) into APK assets...');
execSync(`npx tsx scripts/export-apk-book-assets.ts "${ASSETS_DIR}"`, {
  cwd: ROOT,
  stdio: 'inherit',
});

// Verify critical web assets & bundled books exist inside assets/
for (const mustHave of [
  'public/index.html',
  'public/cdc-cached-manifest.json',
  'public/offline-catalog.json',
  'public/apk-book-index.json',
  'public/fonts/NotoNaskhArabic-Regular.ttf',
  'public/fonts/NotoNastaliqUrdu-Regular.ttf',
  'public/assets/aistudio/IMG_1898_1847039a.jpeg',
  'cdc-pdfs/cdc_g1_nepali.pdf',
]) {
  if (!fs.existsSync(path.join(ASSETS_DIR, mustHave))) {
    throw new Error(`Missing required asset in APK bundle: ${mustHave}`);
  }
}

// 4. Compile & link Android resources + manifest + assets via aapt2
console.log('==> Step 3: Compiling Android resources & linking APK package (aapt2)...');
const resZip = path.join(COMPILED_RES, 'res.zip');
run(AAPT2, ['compile', '--dir', RES_WORK, '-o', resZip]);

const unsignedApk = path.join(WORK_DIR, 'unsigned.apk');
run(AAPT2, [
  'link',
  '-I',
  ANDROID_JAR,
  '--manifest',
  path.join(ROOT, 'android-mobile', 'AndroidManifest.xml'),
  '--java',
  GEN_JAVA,
  '-0',
  '.pdf',
  '-A',
  ASSETS_DIR,
  '-o',
  unsignedApk,
  resZip,
]);

// 5. Compile Java sources -> .class -> classes.dex (d8)
console.log('==> Step 4: Compiling Java sources & generating Android DEX bytecode (javac + d8)...');
const javaFiles = [
  ...walkFiles(path.join(ROOT, 'android-mobile', 'src'), '.java'),
  ...walkFiles(GEN_JAVA, '.java'),
];
run(JAVAC, [
  '--release',
  '8',
  '-classpath',
  ANDROID_JAR,
  '-d',
  CLASSES_DIR,
  ...javaFiles,
]);

const classFiles = walkFiles(CLASSES_DIR, '.class');
run(D8, [
  '--release',
  '--min-api',
  '23',
  '--lib',
  ANDROID_JAR,
  '--output',
  DEX_DIR,
  ...classFiles,
]);

const classesDex = path.join(DEX_DIR, 'classes.dex');
if (!fs.existsSync(classesDex)) {
  throw new Error('d8 did not produce classes.dex');
}

// 6. Add classes.dex into unsigned.apk using built-in python3 zipfile
run('python3', [
  '-c',
  'import zipfile, sys; z = zipfile.ZipFile(sys.argv[1], "a", zipfile.ZIP_DEFLATED); z.write(sys.argv[2], "classes.dex"); z.close()',
  unsignedApk,
  classesDex,
]);

// 7. Zipalign (4-byte alignment required for Android 11+)
console.log('==> Step 5: Aligning & cryptographically signing APK (zipalign + apksigner v1/v2/v3)...');
const alignedApk = path.join(WORK_DIR, 'aligned.apk');
run(ZIPALIGN, ['-p', '-f', '4', unsignedApk, alignedApk]);

// 8. Create release keystore in temp dir and sign with v1 + v2 + v3 schemes
const keystorePath = path.join(WORK_DIR, 'release.jks');
const storePass = crypto.randomBytes(16).toString('hex');
run(KEYTOOL, [
  '-genkeypair',
  '-v',
  '-keystore',
  keystorePath,
  '-alias',
  'mysmartschool',
  '-keyalg',
  'RSA',
  '-keysize',
  '2048',
  '-validity',
  '9125',
  '-storepass',
  storePass,
  '-keypass',
  storePass,
  '-dname',
  'CN=MY SMART SCHOOL, OU=Education, O=Developer Jahagir, L=Kathmandu, S=Bagmati, C=NP',
]);

run(APKSIGNER, [
  'sign',
  '--ks',
  keystorePath,
  '--ks-key-alias',
  'mysmartschool',
  '--ks-pass',
  `pass:${storePass}`,
  '--key-pass',
  `pass:${storePass}`,
  '--v1-signing-enabled',
  'true',
  '--v2-signing-enabled',
  'true',
  '--v3-signing-enabled',
  'true',
  '--out',
  FINAL_APK,
  alignedApk,
]);

// Remove temporary keystore & scratch dir immediately
fs.rmSync(WORK_DIR, { recursive: true, force: true });

// 9. Verify final signed APK with Google apksigner & aapt2 badging
console.log('==> Step 6: Verifying final signed APK integrity...');
run(APKSIGNER, ['verify', '--verbose', '--print-certs', FINAL_APK]);
const badging = execFileSync(AAPT2, ['dump', 'badging', FINAL_APK], { encoding: 'utf8' });
const pkgLine = badging.split('\n').find((l) => l.startsWith('package:')) || '';
const labelLine = badging.split('\n').find((l) => l.startsWith('application-label:')) || '';

const stat = fs.statSync(FINAL_APK);
const shaHash = crypto.createHash('sha256');
const shaFd = fs.openSync(FINAL_APK, 'r');
try {
  const chunk = Buffer.allocUnsafe(1024 * 1024);
  let bytesRead = 0;
  while ((bytesRead = fs.readSync(shaFd, chunk, 0, chunk.length, null)) > 0) {
    shaHash.update(chunk.subarray(0, bytesRead));
  }
} finally {
  fs.closeSync(shaFd);
}
const sha256 = shaHash.digest('hex');

console.log('==============================================================');
console.log('  SUCCESS! REAL SIGNED ANDROID APK READY');
console.log('==============================================================');
console.log(`  File    : ${FINAL_APK}`);
console.log(`  Package : ${pkgLine}`);
console.log(`  Label   : ${labelLine}`);
console.log(`  Size    : ${(stat.size / (1024 * 1024)).toFixed(2)} MB (${stat.size} bytes)`);
console.log(`  SHA-256 : ${sha256}`);
console.log('==============================================================');

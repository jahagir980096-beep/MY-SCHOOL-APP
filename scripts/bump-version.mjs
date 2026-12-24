#!/usr/bin/env node
/**
 * MY SMART SCHOOL — Single-Command Release Version Bumper
 *
 * Usage:
 *   node scripts/bump-version.mjs            # increments patch (1.1.3 -> 1.1.4)
 *   node scripts/bump-version.mjs minor      # increments minor (1.1.3 -> 1.2.0)
 *   node scripts/bump-version.mjs major      # increments major (1.1.3 -> 2.0.0)
 *   node scripts/bump-version.mjs 1.2.5      # sets explicit semver version
 *
 * Automatically keeps package.json and all app/server version fallback constants in sync.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function parseSemver(ver) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(ver || '').trim());
  if (!m) {
    throw new Error(`Invalid semver version "${ver}". Expected major.minor.patch (e.g. 1.1.4).`);
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function computeNextVersion(current, arg) {
  const [maj, min, pat] = parseSemver(current);
  const target = String(arg || 'patch').trim().toLowerCase();
  if (target === 'patch') return `${maj}.${min}.${pat + 1}`;
  if (target === 'minor') return `${maj}.${min + 1}.0`;
  if (target === 'major') return `${maj + 1}.0.0`;
  // Explicit version
  parseSemver(target);
  return target;
}

const pkgPath = path.join(rootDir, 'package.json');
const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
const pkg = JSON.parse(pkgRaw);
const oldVersion = String(pkg.version || '1.0.0');
const nextVersion = computeNextVersion(oldVersion, process.argv[2]);

if (oldVersion === nextVersion) {
  console.log(`Version is already ${nextVersion}. Nothing changed.`);
  process.exit(0);
}

const updatedPkgRaw = pkgRaw.replace(
  /("version"\s*:\s*")(\d+\.\d+\.\d+)(")/,
  `$1${nextVersion}$3`
);
if (updatedPkgRaw === pkgRaw) {
  throw new Error('Could not locate "version" field inside package.json.');
}
fs.writeFileSync(pkgPath, updatedPkgRaw, 'utf8');

const syncedFiles = [
  {
    rel: 'src/lib/appInfo.ts',
    pattern: /(typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ \? __APP_VERSION__ : ')(\d+\.\d+\.\d+)(')/,
  },
  {
    rel: 'src/lib/autoVersionUpdater.ts',
    pattern: /(You are on the latest version \(v\$\{curVer \|\| ')(\d+\.\d+\.\d+)('\}\)\.)/,
  },
  {
    rel: 'src/server/updateEngine.ts',
    pattern: /(export const DEFAULT_APP_VERSION = ')(\d+\.\d+\.\d+)(')/,
  },
  {
    rel: 'src/components/UpdateCenterView.tsx',
    pattern: /(v\{status\?\.currentVersion \|\| ')(\d+\.\d+\.\d+)('\})/,
  },
];

const changed = ['package.json'];
for (const entry of syncedFiles) {
  const fullPath = path.join(rootDir, entry.rel);
  if (!fs.existsSync(fullPath)) continue;
  const raw = fs.readFileSync(fullPath, 'utf8');
  const next = raw.replace(entry.pattern, `$1${nextVersion}$3`);
  if (next !== raw) {
    fs.writeFileSync(fullPath, next, 'utf8');
    changed.push(entry.rel);
  }
}

const [maj, min, pat] = parseSemver(nextVersion);
const androidBaseCode = maj * 10000 + min * 100 + pat;

console.log(`Version bumped: ${oldVersion} -> ${nextVersion}`);
console.log(`Android base versionCode: ${androidBaseCode} (+ GITHUB_RUN_NUMBER in CI)`);
console.log(`Updated files: ${changed.join(', ')}`);

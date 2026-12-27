#!/usr/bin/env node
/**
 * MY SMART SCHOOL — Single-Command Release Version Bumper
 *
 * Usage:
 *   node scripts/bump-version.mjs                        # increments patch (1.1.5 -> 1.1.6)
 *   node scripts/bump-version.mjs minor                  # increments minor (1.1.5 -> 1.2.0)
 *   node scripts/bump-version.mjs major                  # increments major (1.1.5 -> 2.0.0)
 *   node scripts/bump-version.mjs 1.2.5                  # sets explicit semver version
 *   node scripts/bump-version.mjs --ensure-above 1.1.6   # bumps only if current <= 1.1.6 (sets 1.1.7)
 *   node scripts/bump-version.mjs --next-above 1.1.6     # ALWAYS bumps +1 above max(current, 1.1.6)
 *   node scripts/bump-version.mjs --dry-run ...          # prints target version without editing files
 *
 * Automatically keeps package.json and fallback version constants in sync.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function parseSemver(ver) {
  const cleaned = String(ver || '').trim().replace(/^v/i, '').split('-')[0];
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(cleaned);
  if (!m) {
    throw new Error(`Invalid semver version "${ver}". Expected major.minor.patch (e.g. 1.1.6).`);
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  }
  return 0;
}

function computeNextVersion(current, args) {
  const [maj, min, pat] = parseSemver(current);
  const nextAboveIdx = args.indexOf('--next-above');
  if (nextAboveIdx !== -1) {
    const floor = args[nextAboveIdx + 1];
    if (!floor) {
      return `${maj}.${min}.${pat + 1}`;
    }
    const [fMaj, fMin, fPat] = parseSemver(floor);
    const floorNorm = `${fMaj}.${fMin}.${fPat}`;
    if (compareSemver(current, floorNorm) >= 0) {
      return `${maj}.${min}.${pat + 1}`;
    }
    return `${fMaj}.${fMin}.${fPat + 1}`;
  }

  const ensureIdx = args.indexOf('--ensure-above');
  if (ensureIdx !== -1) {
    const floor = args[ensureIdx + 1];
    if (!floor) {
      throw new Error('Missing version argument after --ensure-above.');
    }
    const [fMaj, fMin, fPat] = parseSemver(floor);
    const floorNorm = `${fMaj}.${fMin}.${fPat}`;
    if (compareSemver(current, floorNorm) > 0) {
      return `${maj}.${min}.${pat}`;
    }
    return `${fMaj}.${fMin}.${fPat + 1}`;
  }

  const target = String(args[0] || 'patch').trim().toLowerCase();
  if (target === 'patch') return `${maj}.${min}.${pat + 1}`;
  if (target === 'minor') return `${maj}.${min + 1}.0`;
  if (target === 'major') return `${maj + 1}.0.0`;
  // Explicit version
  const [tMaj, tMin, tPat] = parseSemver(target);
  return `${tMaj}.${tMin}.${tPat}`;
}

const rawArgs = process.argv.slice(2);
const dryRun = rawArgs.includes('--dry-run');
const args = rawArgs.filter((a) => a !== '--dry-run');

const pkgPath = path.join(rootDir, 'package.json');
const pkgRaw = fs.readFileSync(pkgPath, 'utf8');
const pkg = JSON.parse(pkgRaw);
const oldVersion = String(pkg.version || '1.0.0');
const nextVersion = computeNextVersion(oldVersion, args);

if (dryRun) {
  console.log(nextVersion);
  process.exit(0);
}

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
    rel: 'src/server/updateEngine.ts',
    pattern: /(export const DEFAULT_APP_VERSION = ')(\d+\.\d+\.\d+)(')/,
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

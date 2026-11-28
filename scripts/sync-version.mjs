// Usage: node scripts/sync-version.mjs [x.y.z[-prerelease][+build]]
// package.json at the repository root is the single source of truth.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERSIONED_FILES = [
  'cli/package.json', 'plugin.json', '.claude-plugin/plugin.json', '.claude-plugin/marketplace.json',
  '.agents/plugins/marketplace.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json',
  '.cursor-plugin/marketplace.json', '.kimi-plugin/plugin.json', '.omp-plugin/marketplace.json',
  '.qoder-plugin/plugin.json',
];
const ALL_VERSION_FILES = [...VERSIONED_FILES, 'package.json', 'package-lock.json'];
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export const isValidSemVer = (value) => typeof value === 'string' && SEMVER.test(value);

function setVersions(value, version) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'version' && typeof child === 'string') value[key] = version;
    else setVersions(child, version);
  }
}

function readJson(file, relative) {
  let value;
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${relative}: invalid JSON (${error.message})`);
  }
  return value;
}

export function syncVersion(repositoryRoot, requestedVersion) {
  const projectRoot = path.resolve(repositoryRoot);
  if (requestedVersion !== undefined && !isValidSemVer(requestedVersion)) {
    throw new TypeError(`"${requestedVersion}" is not a semver version`);
  }

  // Read and validate every source file before changing any of them.
  const files = new Map();
  for (const relative of ALL_VERSION_FILES) {
    const file = path.join(projectRoot, relative);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`${relative}: expected a regular file`);
    const original = fs.readFileSync(file);
    files.set(relative, { file, original, mode: stat.mode & 0o777, data: readJson(file, relative) });
  }

  const rootPackage = files.get('package.json').data;
  const version = requestedVersion ?? rootPackage.version;
  if (!isValidSemVer(version)) throw new TypeError(`"${version}" is not a semver version`);
  rootPackage.version = version;
  for (const relative of VERSIONED_FILES) setVersions(files.get(relative).data, version);

  const lock = files.get('package-lock.json').data;
  lock.version = version;
  if (lock.packages?.['']) lock.packages[''].version = version;

  for (const item of files.values()) item.contents = `${JSON.stringify(item.data, null, 2)}\n`;

  const staged = [];
  const committed = [];
  try {
    for (const [relative, item] of files) {
      const temporary = `${item.file}.tmp-${randomUUID()}`;
      staged.push({ relative, ...item, temporary });
      fs.writeFileSync(temporary, item.contents, { mode: item.mode });
    }
    for (const item of staged) {
      if (!fs.readFileSync(item.file).equals(item.original)) {
        throw new Error(`${item.relative}: changed during version sync; refusing to overwrite`);
      }
      fs.renameSync(item.temporary, item.file);
      committed.push(item);
    }
  } catch (error) {
    const rollbackErrors = [];
    for (const item of committed.reverse()) {
      const temporary = `${item.file}.rollback-${randomUUID()}`;
      try {
        fs.writeFileSync(temporary, item.original, { mode: item.mode });
        fs.renameSync(temporary, item.file);
      } catch (rollbackError) {
        rollbackErrors.push(`${item.relative}: ${rollbackError.message}`);
        try { fs.rmSync(temporary, { force: true }); } catch { /* preserve the original error */ }
      }
    }
    for (const item of staged) {
      try { fs.rmSync(item.temporary, { force: true }); } catch { /* preserve the original error */ }
    }
    if (rollbackErrors.length) {
      throw new Error(`${error.message}; rollback gagal (${rollbackErrors.join('; ')})`);
    }
    throw error;
  }

  return version;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 3) {
    console.error('Usage: node scripts/sync-version.mjs [x.y.z[-prerelease][+build]]');
    process.exitCode = 2;
  } else {
    try {
      const version = syncVersion(root, process.argv[2]);
      console.log(`All package and plugin manifests set to ${version} from root package.json.`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = error instanceof TypeError ? 2 : 1;
    }
  }
}

'use strict';

// On-demand supporting files for vendored skills. The npm package leaves out large binaries and
// oversized files from vendored upstream skills; each one is recorded in the skill's SOURCE.json
// with a SHA-256, so it can be fetched from the upstream repository at the pinned commit, verified
// byte-for-byte, and kept in a content-addressed local cache. Nothing unverified is ever served.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');

const shaPattern = /^[0-9a-f]{64}$/;
const maxFileBytes = 64 * 1024 * 1024;
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function cacheDir() {
  const base = process.env.KNACKHOUND_CACHE ||
    path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'knackhound');
  return path.join(base, 'files');
}

// Returns verified bytes from the cache, or null.
function readCached(sha) {
  if (!shaPattern.test(sha)) return null;
  let bytes;
  try {
    const file = path.join(cacheDir(), sha);
    if (!fs.lstatSync(file).isFile()) return null;
    bytes = fs.readFileSync(file);
  } catch {
    return null;
  }
  return sha256(bytes) === sha ? bytes : null;
}

function writeCached(sha, bytes) {
  const dir = cacheDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const temporary = path.join(dir, sha + '.' + process.pid + '.tmp');
  fs.writeFileSync(temporary, bytes, { flag: 'wx', mode: 0o600 });
  fs.renameSync(temporary, path.join(dir, sha));
}

// Files a vendored skill records but the installed package does not contain.
function missingFiles(skillDir, source) {
  const files = source?.contentIntegrity?.files || {};
  const notices = (source?.licenseFiles || []).filter(n => !fs.existsSync(path.join(skillDir, n.localPath)))
    .map(n => ({ name: n.localPath, sha: n.sha256, sourcePath: n.sourcePath }));
  return notices.concat(Object.entries(files).filter(([name]) => !fs.existsSync(path.join(skillDir, name)))
    .map(([name, sha]) => ({ name, sha })));
}

/**
 * Fetch and cache every missing file of one vendored skill.
 * @returns {Promise<{ fetched: number, cached: number }>}
 */
async function hydrate(skillDir, source, { fetchImpl } = {}) {
  const upstream = source?.upstream;
  let fetched = 0;
  let cached = 0;
  for (const { name, sha, sourcePath } of missingFiles(skillDir, source)) {
    // Network code loads only when a file is actually missing.
    const { requestBytes, safeSegments } = require('./federation');
    if (readCached(sha)) {
      cached += 1;
      continue;
    }
    const base = upstream?.path === '.' ? '' : String(upstream?.path || '').replace(/\/$/, ''); // '.' is the repository root
    const file = sourcePath ?? (base ? base + '/' + name : name);
    if (!upstream?.repo || !/^[0-9a-f]{40}$/.test(upstream.commit || '') || !safeSegments(upstream.repo) || !safeSegments(file) || !shaPattern.test(sha)) {
      throw new Error('This skill file cannot be fetched safely: ' + name);
    }
    const bytes = await requestBytes(`https://raw.githubusercontent.com/${upstream.repo}/${upstream.commit}/${file}`,
      { fetchImpl, limit: maxFileBytes, timeout: 60000 });
    if (sha256(bytes) !== sha) throw new Error('Fetched file did not match its recorded checksum: ' + name);
    writeCached(sha, bytes);
    fetched += 1;
  }
  return { fetched, cached };
}

module.exports = { cacheDir, hydrate, missingFiles, readCached };

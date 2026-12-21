'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { hydrate, missingFiles, readCached, cacheDir } = require('../lib/remote-assets');

const sha = (text) => createHash('sha256').update(text).digest('hex');
const commit = 'a'.repeat(40);

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knackhound-remote-'));
  const old = process.env.KNACKHOUND_CACHE;
  process.env.KNACKHOUND_CACHE = path.join(dir, 'cache');
  t.after(() => {
    if (old === undefined) delete process.env.KNACKHOUND_CACHE; else process.env.KNACKHOUND_CACHE = old;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const skillDir = path.join(dir, 'skill');
  fs.mkdirSync(skillDir);
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), 'present');
  const source = {
    upstream: { repo: 'owner/repo', commit, path: 'skills/demo' },
    contentIntegrity: { files: { 'SKILL.md': sha('present'), 'assets/photo.png': sha('photo-bytes') } },
  };
  return { skillDir, source };
}

test('missing vendored files are fetched from the pinned commit and verified before caching', async (t) => {
  const { skillDir, source } = fixture(t);
  assert.deepEqual(missingFiles(skillDir, source).map(({ name }) => name), ['assets/photo.png']);
  const urls = [];
  const fetchImpl = async (url) => { urls.push(String(url)); return new Response('photo-bytes'); };
  assert.deepEqual(await hydrate(skillDir, source, { fetchImpl }), { fetched: 1, cached: 0 });
  assert.deepEqual(urls, [`https://raw.githubusercontent.com/owner/repo/${commit}/skills/demo/assets/photo.png`]);
  assert.equal(readCached(sha('photo-bytes')).toString(), 'photo-bytes');
  assert.deepEqual(await hydrate(skillDir, source, { fetchImpl: async () => { throw new Error('no second fetch'); } }), { fetched: 0, cached: 1 });
});

test('a tampered download or a tampered cache entry is never served', async (t) => {
  const { skillDir, source } = fixture(t);
  await assert.rejects(hydrate(skillDir, source, { fetchImpl: async () => new Response('evil') }), /checksum/);
  assert.equal(readCached(sha('photo-bytes')), null);
  fs.mkdirSync(cacheDir(), { recursive: true });
  fs.writeFileSync(path.join(cacheDir(), sha('photo-bytes')), 'evil');
  assert.equal(readCached(sha('photo-bytes')), null);
});

test('unsafe upstream paths are refused without a request', async (t) => {
  const { skillDir, source } = fixture(t);
  source.contentIntegrity.files = { '../../etc/passwd': sha('x') };
  await assert.rejects(hydrate(skillDir, source, { fetchImpl: async () => { throw new Error('requested'); } }), /safely/);
  source.contentIntegrity.files = { 'a.png': sha('x') };
  source.upstream.commit = 'main';
  await assert.rejects(hydrate(skillDir, source, { fetchImpl: async () => { throw new Error('requested'); } }), /safely/);
});

test('the slim package leaves out only recoverable vendored files and never instructions or notices', () => {
  const root = path.join(__dirname, '..');
  const { excluded } = require('../scripts/package-slim');
  const { skills } = require('../registry/skills.json');
  const list = excluded();
  assert.ok(list.length > 0);
  for (const { skill: skillPath, name } of list) {
    const source = JSON.parse(fs.readFileSync(path.join(root, skillPath, 'SOURCE.json'), 'utf8'));
    assert.match(source.upstream?.commit || '', /^[0-9a-f]{40}$/, skillPath);
    assert.ok(Object.hasOwn(source.contentIntegrity.files, name), skillPath + '/' + name);
    assert.notEqual(name, 'SKILL.md');
    assert.ok(!(source.licenseFiles || []).some(({ localPath }) => localPath === name));
  }
  for (const skill of skills) {
    assert.equal(fs.existsSync(path.join(root, skill.path, '.npmignore')), false, 'generated .npmignore left behind in ' + skill.path);
  }
  // Every curated SKILL.md ships, so instructions never depend on the network.
  assert.ok(!list.some(({ name }) => name === 'SKILL.md'));
  // The list command reports the same set.
  const reported = JSON.parse(execFileSync(process.execPath, [path.join(root, 'scripts/package-slim.js'), '--list'], { encoding: 'utf8' }));
  assert.equal(reported.files, list.length);
});

test('inherited notices resolve at their pinned repository paths, outside the skill directory', async t => {
  const { skillDir, source } = fixture(t);
  source.contentIntegrity.files = {};
  source.licenseFiles = [{ sourcePath: 'LICENSE', localPath: 'upstream-licenses/LICENSE', sha256: sha('notice') }];
  const result = await hydrate(skillDir, source, { fetchImpl: async url => {
    assert.equal(url, 'https://raw.githubusercontent.com/owner/repo/' + commit + '/LICENSE');
    return new Response('notice');
  } });
  assert.equal(result.fetched, 1);
  assert.equal(readCached(sha('notice')).toString(), 'notice');
});

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { skills } = require('../registry/skills.json');
const localAssets = require('../catalog/local-assets.json');
const { fallbackNotice, licenseEvidence } = require('./catalog-policy');
const { readCached } = require('./remote-assets');

// Managed hosts can strip extensionless and hidden files.
let embeddedNotices;
function useNoticeBundle(bundle) {
  embeddedNotices = bundle;
}

const byId = new Map(skills.map(skill => [skill.id, skill]));

function readAsset(dir, name, maxBytes = Infinity) {
  if (typeof name !== 'string' || name.includes('\\') ||
      name.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid curated asset path.');
  }
  const target = path.join(dir, name);
  const info = fs.lstatSync(target);
  if (!info.isFile() || fs.realpathSync(target) !== target) throw new Error('Expected a regular curated file: ' + name);
  if (info.size > maxBytes) throw new Error('The file exceeds 64 KiB. Read it from a local skill checkout.');
  const data = fs.readFileSync(target);
  if (data.length > maxBytes) throw new Error('The file exceeds 64 KiB. Read it from a local skill checkout.');
  return { name, data, mode: info.mode & 0o777 };
}

function curatedInventory(root, id) {
  const skill = byId.get(id);
  const evidence = licenseEvidence(skill);
  if (!evidence) throw new Error('Verified local skill required for a native archive or export.');
  const dir = path.join(fs.realpathSync(root), skill.path);
  const provenance = readAsset(dir, 'SOURCE.json');
  const source = JSON.parse(provenance.data);
  if (source.id !== id) throw new Error('Curated source ID does not match: ' + id);
  const inventory = localAssets[id] || source.contentIntegrity?.files;
  if (!inventory || !Object.hasOwn(inventory, 'SKILL.md')) throw new Error('Missing curated inventory for ' + id);
  const expected = new Map(Object.entries(inventory));
  for (const { localPath, sha256 } of source.licenseFiles || []) expected.set(localPath, sha256);
  const executablePaths = new Set(source.contentIntegrity?.executablePaths);
  if (expected.has(provenance.name)) throw new Error('Duplicate curated asset: ' + provenance.name);
  // A vendored file left out of the npm package is served from the verified local cache.
  function remoteAsset(name, maxBytes = Infinity) {
    const sha = expected.get(name);
    let data = sha && readCached(sha);
    // Some managed deployments omit extensionless LICENSE files. The site build
    // keeps a second, content-addressed copy. read() verifies either source.
    if (!data && evidence.files.includes(name)) {
      const bundle = path.join(root, 'site/.work/notices.json');
      if (embeddedNotices?.[sha]) {
        data = Buffer.from(embeddedNotices[sha], 'base64');
      } else if (fs.existsSync(bundle)) {
        const encoded = JSON.parse(fs.readFileSync(bundle, 'utf8'))[sha];
        if (encoded) data = Buffer.from(encoded, 'base64');
      }
      if (!data) throw new Error('Required license notice unavailable. Choose another verified skill.');
    }
    if (!data) throw new Error('This file is fetched on demand: run `knackhound fetch ' + id + '` (network) and retry: ' + name);
    if (data.length > maxBytes) throw new Error('The file exceeds 64 KiB. Read it from a local skill checkout.');
    return { name, data, mode: executablePaths.has(name) ? 0o755 : 0o644 };
  }
  for (const file of evidence.files) {
    if (!expected.has(file)) throw new Error('Missing curated license notice: ' + file);
  }
  function read(name, maxBytes) {
    if (!expected.has(name)) throw new Error('Use a relative text file path from get_skill. Use get_skill for instructions and provenance.');
    const asset = fs.existsSync(path.join(dir, name)) ? readAsset(dir, name, maxBytes) : remoteAsset(name, maxBytes);
    const digest = createHash('sha256').update(asset.data).digest('hex');
    if (digest !== expected.get(name)) throw new Error('Curated asset differs from its recorded checksum: ' + name);
    if (source.contentIntegrity) {
      const wantExecutable = executablePaths.has(name);
      // Managed Vercel and Hostinger packaging can change file modes after upload or build.
      if (process.env.VERCEL || process.env.KNACKHOUND_HOSTINGER_RUNTIME === "1") {
        asset.mode = wantExecutable ? 0o755 : 0o644;
      } else if (Boolean(asset.mode & 0o111) !== wantExecutable) {
        throw new Error('Curated asset differs from its recorded executable mode: ' + name);
      }
    }
    return asset;
  }
  return { skill, source, provenance, noticeFiles: evidence.files, files: [...expected.keys()].sort(), read,
    fallback: () => fallbackNotice(root, skill, evidence) };
}

function readCuratedAssets(root, id, { publicSource = false } = {}) {
  const inventory = curatedInventory(root, id);
  const { source, provenance } = inventory;
  if (publicSource && Object.hasOwn(source, 'originalPath')) {
    delete source.originalPath;
    provenance.data = Buffer.from(JSON.stringify(source, null, 2) + '\n');
  }
  const assets = [provenance, ...inventory.files.map(name => inventory.read(name))];
  let generatedNotice;
  if (!inventory.noticeFiles.length) {
    const { file, content } = inventory.fallback();
    if (inventory.files.includes(file)) throw new Error('Duplicate curated license notice: ' + file);
    generatedNotice = { name: file, data: Buffer.from(content), mode: 0o644 };
  }
  return { assets, generatedNotice };
}

function writeAsset(directory, { name, data, mode }) {
  const target = path.join(directory, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data, { flag: 'wx', mode });
  fs.chmodSync(target, mode);
}

// Fetch, verify and cache any vendored file the installed package left out. No-op when complete.
async function ensureCuratedFiles(root, id, options) {
  const skill = byId.get(id);
  if (!skill) throw new Error('Unknown skill: ' + id);
  const dir = path.join(fs.realpathSync(root), skill.path);
  const source = JSON.parse(fs.readFileSync(path.join(dir, 'SOURCE.json'), 'utf8'));
  return require('./remote-assets').hydrate(dir, source, options);
}

module.exports = { useNoticeBundle, curatedInventory, ensureCuratedFiles, readCuratedAssets, writeAsset };

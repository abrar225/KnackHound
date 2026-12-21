'use strict';

// Warm only exact, approved instruction and notice pins. No discovery, scripts or version changes.
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { listFederated, readMirror, mirrorPath, retrieve, digest, decode, scanSkill } = require('../lib/federation');

async function prepare(ids, load = retrieve) {
  const catalog = new Map(listFederated().map(s => [s.id,s]));
  const skills = [...new Set(ids)].map(id => {
    if (!catalog.has(id)) throw Error('Unknown or restricted priority skill: ' + id);
    return catalog.get(id);
  });
  const files = new Map();
  for (const s of skills) {
    const pins = [...s.licenseEvidence, {path:s.upstream.path,sha256:s.checksum}];
    for (const {path:file, sha256} of pins) {
      if (!s.mirror.includes(sha256)) throw Error('Not approved for mirroring: '+s.id);
      if (!readMirror(sha256)) files.set(sha256, [s.upstream.repo, s.upstream.commit, file]);
    }
  }
  fs.mkdirSync(mirrorPath, {recursive:true});
  if (!fs.lstatSync(mirrorPath).isDirectory()) throw Error('Invalid mirror directory');
  const remaining = [...files];
  async function worker() {
    while (remaining.length) {
      const [hash, source] = remaining.pop();
      const bytes = await load(...source);
      if (digest(bytes) !== hash) throw Error('Mirror checksum mismatch: '+source[2]);
      if (scanSkill(decode(bytes)).blocked) throw Error('Rejected by trust scan: '+source[2]);
      const tmp = path.join(mirrorPath, randomUUID());
      fs.writeFileSync(tmp,bytes,{flag:'wx'});
      try {
        fs.linkSync(tmp, path.join(mirrorPath,hash));
      } catch (e) {
        if (e.code !== 'EEXIST' || !readMirror(hash)) throw e;
      } finally {
        fs.unlinkSync(tmp);
      }
    }
  }
  await Promise.all(Array.from({length:4},worker));
  return {skills:skills.length, downloaded:files.size};
}

if (require.main === module) {
  const ids = process.argv.slice(2);
  prepare(ids.length ? ids : require('../lib/everyday').prioritySkills)
    .then(stats=>console.log('Verified priority skills',stats))
    .catch(err=>{console.error(err.message); process.exitCode=1;});
}
module.exports = {prepare};

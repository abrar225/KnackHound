'use strict';

// Abort the build before publishing a curated skill without instructions or notices.
const fs = require('node:fs');
const path = require('node:path');
const { skills } = require('../../registry/skills.json');
const { mayDeliver } = require('../../lib/catalog-policy');
const { curatedInventory } = require('../../lib/curated-assets');
const root = path.resolve(__dirname, '../..');
const notices = {};
const approved = skills.filter(mayDeliver);
const counts = require('../../catalog/counts.json');
if (approved.length !== counts.deliverable - counts.community) throw Error('Curated delivery count disagrees with the generated catalog.');
for (const { id, path: dir } of approved) {
  const inventory = curatedInventory(root, id);
  if (!inventory.noticeFiles.length) inventory.fallback();
  for (const name of ['SKILL.md', ...inventory.noticeFiles]) {
    // A workstation cache or an old bundle must not mask a missing build input.
    if (!fs.existsSync(path.join(root, dir, name))) throw Error('Missing ' + id + '/' + name);
    const { data } = inventory.read(name);
    if (name !== 'SKILL.md') {
      const hash = require('node:crypto').createHash('sha256').update(data).digest('hex');
      notices[hash] = data.toString('base64');
    }
  }
}
fs.mkdirSync(path.join(root, 'site/.work'), { recursive: true });
fs.writeFileSync(path.join(root, 'site/.work/notices.json'), JSON.stringify(notices));
console.log('Verified ' + approved.length + ' curated entries, bundled ' + Object.keys(notices).length + ' distinct notices.');

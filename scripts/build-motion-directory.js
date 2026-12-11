#!/usr/bin/env node
'use strict';

// Builds catalog/motion-directory.json: link-only listings of animations made by other creators.
// Nothing here is a copy of their work. Each item is a name, a family label and a link to the creator's own page.
//
//   node scripts/build-motion-directory.js           write the file
//   node scripts/build-motion-directory.js --check   fail if the file differs from the snapshot

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const snapshotFile = path.join(root, 'catalog/intake/metalforge-free-listing-2026-12-11.json');
const outFile = path.join(root, 'catalog/motion-directory.json');

const ORIGIN = 'https://metalforge.xyz';
const source = {
  id: 'metalforge',
  name: 'MetalForge',
  url: ORIGIN + '/',
  termsUrl: ORIGIN + '/terms',
  listingUrl: ORIGIN + '/?category=free',
  capturedOn: '2026-12-11',
  credit: 'Effects, names and assets belong to MetalForge. KnackHound lists them for discovery only and hosts none of their code, prompts, previews or images. Open the effect on MetalForge to preview it and get it under MetalForge\'s terms.',
};

// Family labels are written for this directory from the item names and page types. Single-item designs need none.
const familyTitles = {
  pixel: 'Pixel-grid loading animations',
  effect: 'Shader effects, glass and orb backgrounds',
  style: 'Thinking-orb styles',
  loaders: 'Loading animations',
  interactions: 'Interactive UI components',
  hearts: 'Animated hearts',
  characters: 'Animated characters',
  worlds: 'Little Worlds scenes',
  buttons: 'Animated buttons',
  crystal: 'Crystal Glass shapes',
  bloom: 'Bloom Text effects',
  fluffy: 'Fluffy Friends characters',
  hovercard: 'Hover cards',
  hand: 'X-Ray Hand scenes',
  jelly: 'Jelly effects',
  sticker: 'Peel stickers',
  retrotv: 'Retro screens',
};

const slug = (href) => href.replace(/^\//, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function build() {
  const snapshot = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
  const counts = new Map();
  for (const item of snapshot.items) counts.set(item.family, (counts.get(item.family) || 0) + 1);
  const grouped = new Set([...counts].filter(([, n]) => n > 1).map(([family]) => family));
  for (const family of grouped) if (!familyTitles[family]) throw new Error('Missing family title: ' + family);
  for (const family of Object.keys(familyTitles)) if (!grouped.has(family)) throw new Error('Unused family title: ' + family);

  const playbookIds = new Set(require('../catalog/motion-playbook.json').entries.map(({ id }) => id));
  const seen = new Set();
  const items = snapshot.items.map((item) => {
    const id = 'metalforge-' + slug(item.href);
    if (seen.has(id) || playbookIds.has(id)) throw new Error('Duplicate directory ID: ' + id);
    seen.add(id);
    if (!item.href.startsWith('/') || item.href.startsWith('//')) throw new Error('Unexpected link: ' + item.href);
    const entry = { id, title: item.title, url: ORIGIN + item.href, web: item.webStatus };
    if (grouped.has(item.family)) entry.family = 'metalforge-' + item.family;
    if (item.platforms) entry.platforms = item.platforms;
    return entry;
  });
  if (items.length !== snapshot.count) throw new Error('Snapshot count does not match its items.');

  const families = [...grouped].map((family) => ({
    id: 'metalforge-' + family, source: source.id, title: familyTitles[family], itemCount: counts.get(family),
  }));
  families.sort((a, b) => b.itemCount - a.itemCount || a.id.localeCompare(b.id));
  return { version: 1, sources: [source], families, items };
}

const data = JSON.stringify(build(), null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (!fs.existsSync(outFile) || fs.readFileSync(outFile, 'utf8') !== data) {
    console.error('catalog/motion-directory.json is out of date. Run node scripts/build-motion-directory.js.');
    process.exit(1);
  }
  console.log('catalog/motion-directory.json is current.');
} else {
  fs.writeFileSync(outFile, data);
  const { items, families } = JSON.parse(data);
  console.log(`catalog/motion-directory.json — ${items.length} items, ${families.length} families`);
}

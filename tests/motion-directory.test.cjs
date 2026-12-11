const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = require('@modelcontextprotocol/sdk/inMemory.js');
const { entries: playbook, findMotion, getMotion } = require('../lib/motion-catalog');
const { sources, families, items, findListings, getListing } = require('../lib/motion-directory');
const { handleRequest } = require('../lib/kit-http');
const { createServer } = require('../bin/mcp-server');
const snapshot = require('../catalog/intake/metalforge-free-listing-2026-12-11.json');

const origin = 'https://metalforge.xyz';

test('every item in the dated snapshot is listed exactly once, with its own link', () => {
  assert.equal(snapshot.count, 372);
  assert.equal(snapshot.items.length, snapshot.count);
  assert.equal(items.length, snapshot.count);
  assert.equal(new Set(items.map(({ id }) => id)).size, items.length);
  const byUrl = new Map(items.map((item) => [item.url, item]));
  for (const row of snapshot.items) {
    const item = byUrl.get(origin + row.href);
    assert.ok(item, 'missing from the directory: ' + row.href);
    assert.equal(item.title, row.title);
    assert.equal(item.web, row.webStatus);
  }
  const counts = {};
  for (const { web } of items) counts[web] = (counts[web] || 0) + 1;
  assert.deepEqual(counts, { web: 243, 'pixel-frames': 108, 'native-only': 17, 'website-unverified': 3, 'image-output': 1 });
});

test('the directory file is generated from the snapshot and has not drifted', () => {
  execFileSync(process.execPath, [path.join(__dirname, '../scripts/build-motion-directory.js'), '--check'], { encoding: 'utf8' });
});

test('listings carry only a name, a family and a link to the creator, never their work', () => {
  const itemKeys = new Set(['id', 'title', 'url', 'web', 'family', 'platforms']);
  for (const item of items) {
    for (const key of Object.keys(item)) assert.ok(itemKeys.has(key), item.id + ' has an unexpected field: ' + key);
    assert.ok(item.url.startsWith(origin + '/'), item.id);
    assert.equal(new URL(item.url).protocol, 'https:');
  }
  const familyKeys = new Set(['id', 'source', 'title', 'itemCount']);
  for (const family of families) {
    for (const key of Object.keys(family)) assert.ok(familyKeys.has(key), family.id + ' has an unexpected field: ' + key);
    assert.equal(items.filter((item) => item.family === family.id).length, family.itemCount, family.id);
  }
  assert.equal(sources.length, 1);
  assert.match(sources[0].credit, /belong to MetalForge/);
  assert.match(sources[0].credit, /hosts none of their code, prompts, previews or images/);
  assert.equal(sources[0].termsUrl, origin + '/terms');
});

test('directory IDs never collide with Motion Playbook IDs, and the Playbook is untouched', () => {
  const ids = new Set(playbook.map(({ id }) => id));
  assert.equal(playbook.length, 237);
  for (const { id } of [...items, ...families]) assert.ok(!ids.has(id), id);
  assert.equal(getMotion('metalforge-hovercard'), null);
});

test('find_motion keeps its Playbook matches and adds credited, link-only directory results beside them', () => {
  assert.equal(findMotion({ query: 'button ripple' }).matches[0].id, 'classic-ripple-click');
  const result = findMotion({ query: 'hover card' });
  assert.ok(result.matches.length);
  assert.deepEqual(result.directory.items.map(({ title }) => title), ['Hover Card', 'Hover Card · Liquid']);
  assert.ok(result.directory.families.some(({ id }) => id === 'metalforge-hovercard'));
  assert.match(result.directory.source.credit, /belong to MetalForge/);
  assert.equal(result.directory.source.url, origin + '/');
  for (const item of result.directory.items) {
    assert.ok(item.url.startsWith(origin + '/'));
    assert.ok(!('prompt' in item));
  }
  assert.match(result.next, /no KnackHound prompt/);
  assert.deepEqual(findMotion({ query: 'shipping invoice reconciliation' }).directory, undefined);
});

test('structured Playbook filters skip the directory, which has no data to honor them', () => {
  assert.equal(findMotion({ query: 'hover card', group: 'ui' }).directory, undefined);
  assert.equal(findMotion({ query: 'hover card', interaction: 'pointer' }).directory, undefined);
  assert.equal(findMotion({ query: 'hover card', includeTech: ['GSAP'] }).directory, undefined);
  assert.equal(findMotion({ query: 'hover card', excludeTech: ['WebGL'] }).directory, undefined);
  assert.equal(findMotion({ query: 'hover card with no WebGL' }).directory, undefined);
});

test('items that are not web effects stay out of web searches unless the brief asks for them', () => {
  const nativeOnly = items.filter(({ web }) => web === 'native-only').map(({ id }) => id);
  assert.equal(nativeOnly.length, 17);
  const plain = findListings({ query: 'animated character' });
  assert.ok(!plain || plain.items.every(({ id }) => !nativeOnly.includes(id)));
  const native = findListings({ query: 'SwiftUI character' });
  assert.ok(native.families.some(({ id }) => id === 'metalforge-characters'));
  const image = items.find(({ web }) => web === 'image-output');
  assert.ok(!findListings({ query: 'layered text' })?.items.some(({ id }) => id === image.id));
  assert.ok(findListings({ query: 'layered text as a gif' }).items.some(({ id }) => id === image.id));
});

test('naming the creator alone lists their families, and unrelated briefs list nothing', () => {
  const overview = findListings({ query: 'metalforge' });
  assert.deepEqual(overview.items, []);
  assert.ok(overview.families.length >= 3);
  assert.equal(findListings({ query: 'quarterly tax filing checklist' }), null);
  assert.equal(findListings({ query: '' }), null);
});

test('exact listing IDs return the creator, credit and link, and never a prompt', () => {
  const item = getListing('metalforge-hovercard');
  assert.equal(item.kind, 'external-listing');
  assert.equal(item.url, origin + '/hovercard');
  assert.equal(item.prompt, null);
  assert.equal(item.previewPath, null);
  assert.match(item.credit, /belong to MetalForge/);
  const family = getListing('metalforge-pixel');
  assert.equal(family.kind, 'external-listing-family');
  assert.equal(family.itemCount, 108);
  assert.equal(family.items.length, 60);
  assert.match(family.more, /Showing 60 of 108/);
  assert.equal(getListing('missing'), null);
  assert.equal(getListing('classic-ripple-click'), null);
});

test('the CLI, HTTP endpoint and MCP tools serve listings and keep their contracts for the Playbook', async () => {
  const cli = (...args) => execFileSync(process.execPath, [path.join(__dirname, '../bin/knackhound.js'), ...args], { encoding: 'utf8' });
  assert.equal(JSON.parse(cli('get-motion', 'metalforge-hovercard')).url, origin + '/hovercard');
  assert.ok(JSON.parse(cli('find-motion', 'hover card')).directory.items.length);

  const found = await handleRequest(new Request('https://example.test/api/kit?motionQuery=hover%20card'));
  assert.ok((await found.json()).directory.items.length);
  const json = await handleRequest(new Request('https://example.test/api/kit?motion=metalforge-hovercard'));
  assert.equal(json.status, 200);
  assert.equal((await json.json()).kind, 'external-listing');
  const markdown = await handleRequest(new Request('https://example.test/api/kit?motion=metalforge-hovercard&format=markdown'));
  const body = await markdown.text();
  assert.match(body, /belong to MetalForge/);
  assert.match(body, /\(https:\/\/metalforge\.xyz\/hovercard\)/);
  assert.doesNotMatch(body, /Implement:/);
  const family = await handleRequest(new Request('https://example.test/api/kit?motion=metalforge-pixel&format=markdown'));
  assert.equal(family.status, 200);
  const familyBody = await family.text();
  assert.match(familyBody, /# Pixel-grid loading animations/);
  assert.match(familyBody, /- \[[^\]]+\]\(https:\/\/metalforge\.xyz\/pixel\//);
  assert.equal((await handleRequest(new Request('https://example.test/api/kit?motion=missing'))).status, 404);
  const demo = await handleRequest(new Request('https://example.test/api/kit?motion=dc-dither-image&format=markdown'));
  assert.match(await demo.text(), /Attribution: dithercn by Leo \/ OpenCore/);

  const server = createServer({ remote: true, root: path.join(__dirname, '..'), endpoint: 'https://example.test' });
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'directory-test', version: '1' });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  const read = (result) => result.structuredContent ?? JSON.parse(result.content[0].text);
  const search = read(await client.callTool({ name: 'find_motion', arguments: { query: 'hover card' } }));
  assert.ok(search.directory.items.length);
  const listing = read(await client.callTool({ name: 'get_motion', arguments: { id: 'metalforge-hovercard' } }));
  assert.equal(listing.kind, 'external-listing');
  const playbookEntry = read(await client.callTool({ name: 'get_motion', arguments: { id: 'classic-ripple-click' } }));
  assert.match(playbookEntry.prompt, /Implement: Ripple click/);
  const missing = await client.callTool({ name: 'get_motion', arguments: { id: 'missing' } });
  assert.equal(missing.isError, true);
  await client.close();
});

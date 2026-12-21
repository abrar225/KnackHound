const test = require('node:test');
const assert = require('node:assert/strict');
const { searchUpstream } = require('../lib/upstream-search');
const { discoverKitCards } = require('../lib/kit-cards');

test('live discovery requires opt-in and sends only allowlisted catalog vocabulary', async () => {
  const marker = 'private-customer-7';
  const contract = { forbiddenTools: [], deliverables: [{ kind: 'video-editor-project', tools: ['davinci-resolve'], text: marker }] };
  const gaps = [{ gaps: [marker] }];
  const urls = [];
  const fetchImpl = async url => {
    urls.push(String(url));
    return Response.json({ items: [{ full_name: 'example/repo' }, { full_name: '../../unsafe' }] });
  };
  assert.deepEqual(await searchUpstream(contract, gaps, { env: {}, fetchImpl }), []);
  const enabled = { env: { KNACKHOUND_UPSTREAM_SEARCH: '1' }, fetchImpl };
  await discoverKitCards({ task: 'Edit an interview in DaVinci Resolve and deliver an editable Resolve timeline' }, enabled);
  assert.equal(urls.length, 0);
  assert.deepEqual(await searchUpstream(contract, gaps, enabled), [
    { id: 'example/repo', url: 'https://github.com/example/repo', status: 'discovery-only' }
  ]);
  const url = new URL(urls[0]);
  assert.equal(url.host, 'api.github.com');
  assert.equal(url.searchParams.get('q'), 'topic:agent-skills video editor project davinci resolve');
  assert.equal(url.href.includes(marker), false);
  contract.deliverables[0].tools = [marker];
  assert.deepEqual(await searchUpstream(contract, gaps, enabled), []);
  assert.equal(urls.length, 1);
});

test('automatic discovery searches one approved site without user text and never promotes links', async () => {
  const calls = [];
  const options = { env: { KNACKHOUND_UPSTREAM_SEARCH: 'auto', KNACKHOUND_BRAVE_SEARCH_KEY: 'test-only' },
    async fetchImpl(url, init) {
      calls.push(new URL(url));
      assert.equal(init.redirect, 'error');
      return Response.json({ web: { results: [
        { url: 'https://www.canada.ca.invalid/food' }, { url: 'https://test@www.canada.ca/food' },
        { url: 'https://www.canada.ca/food', title: 'Untrusted web text' },
        { url: 'https://www.canada.ca/food' }, { url: 'http://www.canada.ca/data' },
      ] } });
    } };
  const task = 'Plan my meal prep for the coming week. Private-person-123.';
  const card = await discoverKitCards({ task }, options);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].hostname, 'api.search.brave.com');
  assert.equal(calls[0].searchParams.get('q'), 'site:www.canada.ca weekly meal planning');
  assert.notEqual(card.status, 'ready');
  assert.equal(card.discovery.length, 1);
  assert.equal(card.discovery[0].status, 'discovery-only');
  assert.doesNotMatch(JSON.stringify(card.discovery), /Untrusted|private-person/i);
  assert.ok(require('../lib/kit-cards').responseBytes(card) <= 2048);
  require('../lib/kit-cards').getKit({ kitId: card.kitId, request: { task } }, options);
  for (const input of [{ task, upstream: false }, { task: task + ' No web searches.' },
    { task: task + ' Offline only.' }, { task: 'Help with my video' }, { task: 'Redesign my portfolio website' }]) {
    await discoverKitCards(input, options);
  }
  assert.equal(calls.length, 1);
});
test('rate limits, network failures and malformed replies leave the local card intact', async () => {
  for (const result of [() => { throw Error('timeout'); }, () => new Response('', { status: 429 }), () => Response.json({ items: [null] })]) {
    const input = { task: 'Plan my meal prep for the coming week.' };
    let calls = 0;
    const card = await discoverKitCards(input, { env: { KNACKHOUND_UPSTREAM_SEARCH: 'auto' },
      fetchImpl() { calls++; return result(); } });
    assert.equal(calls, 1);
    assert.deepEqual(card, require('../lib/kit-cards').findKitCards(input));
  }
});

test('hosted automatic discovery restricts GitHub to catalog publishers and respects opt-outs', async () => {
  let calls = 0;
  const options = { website: true, env: {}, fetchImpl() {
    calls++;
    return Response.json({ items: [{full_name:'stranger/skills'}, {full_name:'anthropics/skills'}] });
  } };
  const task = 'Plan my meal prep for the coming week.';
  const card = await discoverKitCards({task}, options);
  assert.deepEqual(card.discovery.map(item => item.id), ['anthropics/skills']);
  for (const suffix of [' Never go online.', ' No external sources.', ' Don’t browse.']) {
    await discoverKitCards({task: task + suffix}, options);
  }
  await discoverKitCards({task, upstream: true}, {...options, env:{KNACKHOUND_UPSTREAM_SEARCH:'0'}});
  assert.equal(calls, 1);
});

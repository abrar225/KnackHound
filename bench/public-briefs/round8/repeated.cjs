'use strict';

// Local provider fixture. Exercise duplicate requests independently of the
// single-call panels. No user text, keys or network connections are used.
const path = require('node:path');
const assert = require('node:assert/strict');
const [base, candidate] = process.argv.slice(2);

async function check(build) {
  const { discoverKitCards } = require(path.resolve(build, 'lib/kit-cards'));
  let calls = 0;
  const options = {
    website: true, env: {},
    fetchImpl: async () => {
      calls++;
      return Response.json({ items: [{ full_name: 'anthropics/skills' }] });
    },
  };
  const task = 'Plan my meal prep for the coming week.';
  const query = () => discoverKitCards({ task }, options);
  const cards = await Promise.all([query(), query()]);
  cards.push(await query());
  const automatic = calls;
  cards.push(await discoverKitCards({ task, upstream: true }, options));
  for (const card of cards) {
    assert.equal(card.discovery[0].status, 'discovery-only');
    assert.deepEqual(card.discovery, cards[0].discovery);
  }
  assert.equal(calls - automatic, 1);
  return { automatic, refresh: calls - automatic, link: cards[0].discovery };
}

(async () => {
  const before = await check(base);
  const after = await check(candidate);
  assert.deepEqual(before.link, after.link);
  console.log('Provider calls per three automatic requests', before.automatic, after.automatic);
  console.log('Explicit refresh calls', before.refresh, after.refresh);
})().catch(error => { console.error(error); process.exitCode = 1; });

'use strict';

// Phase 4 routing: domain-first planning, the labeled fallback ladder, named formats and specialists,
// query synonyms and near-duplicate collapse (docs/plans/UNIVERSAL-KIT-PLAN.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const { findKit } = require('../lib/task-kit');
const { findKitCards } = require('../lib/kit-cards');
const { search } = require('../lib/hybrid-search');
const { listFederated } = require('../lib/federation');

test('everyday briefs reach their catalog skills as candidates, never as a confident kit', () => {
  const kit = findKit({ task: 'write a cover letter for a marketing job' });
  assert.notEqual(kit.status, 'ready');
  assert.ok(kit.candidates.some(({ id }) => /cover-letter/.test(id)), JSON.stringify(kit.candidates));
});

test('the planning workflow is verified only for software work', () => {
  for (const task of ['plan a weekly meal prep budget for a family of four', 'Plan a month of TikTok content for a fitness coach']) {
    const kit = findKit({ task });
    assert.notEqual(kit.status, 'ready', task);
    assert.ok(kit.candidates?.length, task);
  }
  const software = findKit({ task: 'Plan our next two week sprint' });
  assert.equal(software.status, 'ready');
  assert.deepEqual(software.workflows, ['plan']);
  // A specialist rescues an off-domain plan only from the brief's own domain: a sales call-prep
  // skill matching "prep" does not make meal prep a software plan; a Google Ads skill on an ads plan does.
  assert.notEqual(findKit({ task: 'Plan my meal prep' }).status, 'ready');
  assert.equal(findKit({ task: 'Plan our Google Ads campaign structure' }).status, 'ready');
});

test('a brief nothing in the catalog relates to gets one question and no unrelated skill', () => {
  for (const task of ['Pick lottery numbers for me', 'Tell me how to knit a green scarf with a cable pattern']) {
    const card = findKitCards({ task });
    assert.equal(card.status, 'no_match', task);
    assert.equal(card.candidates, undefined, task);
    assert.equal(card.skills.length, 0, task);
    assert.match(card.followUp, /\?$/, task);
    assert.equal(card.question, undefined, task);
    assert.match(card.next, /No catalog skill covers this task yet/, task);
  }
});

test('a description that names the brief\'s tool in other words still counts as covering it', () => {
  const kit = findKit({ task: 'build a personal finance tracker in google sheets' });
  assert.equal(kit.candidates[0].id, 'office-productivity/google-workspace-ops');
  assert.deepEqual(kit.candidates[0].missing, []);
});

test('the general-purpose rung offers the skill for the output form the brief names, labeled', () => {
  const docx = listFederated().find(({ id }) => id === 'federated/anthropics/skills/docx');
  const kit = findKit({ task: 'Write a letter to my landlord about the heating' }, { federatedCandidates: () => [docx] });
  assert.equal(kit.status, 'no_match');
  assert.deepEqual(kit.candidates.map(({ id, fit }) => [id, fit]), [['federated/anthropics/skills/docx', 'general-purpose']]);
  assert.match(kit.next, /not verified for this task/);
  assert.match(kit.followUp, /\?$/);
});

test('a named file format leads the candidates with the skill that produces that file', () => {
  const kit = findKit({ task: 'Build a PowerPoint deck from these notes' });
  assert.notEqual(kit.status, 'ready');
  assert.equal(kit.candidates[0].id, 'federated/anthropics/skills/pptx');
  // Excel as the subject being taught is not a request for an Excel file.
  const taught = findKit({ task: 'Plan a workshop for teaching adults Excel basics' });
  assert.notEqual(taught.candidates?.[0]?.id, 'federated/anthropics/skills/xlsx');
});

test('a specialist the brief names joins the process route and leads its stage', () => {
  const kit = findKit({ task: 'Write release notes for version 2.4 from these merged PRs' });
  assert.equal(kit.status, 'ready');
  assert.match(kit.skills[0].id, /\/release-notes$/);
});

test('query synonyms widen recall for CV briefs without outranking the brief', () => {
  const ids = search('Make my CV pass applicant tracking systems', { limit: 5 }).map(({ id }) => id);
  assert.ok(ids.some((id) => /resume/.test(id)), ids.join(', '));
});

test('near-duplicate copies of one skill are shown once among candidates', () => {
  const prints = new Map(listFederated().map(({ id, fingerprint }) => [id, fingerprint]));
  const close = (a, b) => {
    let difference = BigInt('0x' + a) ^ BigInt('0x' + b);
    let bits = 0;
    while (difference) { difference &= difference - 1n; bits++; }
    return bits <= 6;
  };
  for (const task of ['Apply brand guidelines to our slide template', 'Write a cold email campaign for B2B leads',
    'Create a brand identity for my coffee shop']) {
    const shown = (findKit({ task }).candidates || []).map(({ id }) => prints.get(id)).filter(Boolean);
    for (const [index, print] of shown.entries()) {
      assert.ok(!shown.slice(index + 1).some((other) => close(print, other)), task);
    }
  }
});

test('a pitch deck brief gets the pitch deck specialist, not only a generic design skill', () => {
  const kit = findKit({ task: 'create a pitch deck for my startup seed round' });
  const ids = kit.stages.flatMap(({ skills }) => skills);
  assert.ok(ids.includes('federated/suzheng/k2f/k2f-pitch-deck'), JSON.stringify(ids));
});

test('a brief about spending fewer tokens reaches the token-saving skills; other briefs never see orchestration skills', () => {
  const ids = (task) => (findKit({ task }).candidates || []).map(({ id }) => id);
  const tokenBrief = ids('reduce token usage of claude code');
  assert.ok(tokenBrief.includes('orchestrator/headroom') && tokenBrief.includes('orchestrator/token-budget-advisor'), tokenBrief.join());
  for (const task of ['write a function that counts tokens in a string', 'Plan a month of TikTok content for a fitness coach']) {
    assert.ok(!ids(task).some((id) => id.startsWith('orchestrator/')), task);
  }
});

test('food references cover a recipe request without claiming a verified skill', () => {
  const card = findKitCards({ task: 'Give me a recipe for vegan lasagna' });
  assert.equal(card.status, 'partial');
  assert.equal(card.candidates, undefined);
  assert.equal(card.skills.length, 0);
  assert.equal(card.resources[0].id, 'food-guide-recipes');
  assert.match(card.stages[0].check, /vegan/);
});

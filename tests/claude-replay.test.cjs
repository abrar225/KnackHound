const { test } = require('node:test');
const assert = require('node:assert/strict');
const { request, control, replay, skill } = require('../bench/claude-replay.cjs');
const { findKitCards, getKit, responseBytes } = require('../lib/kit-cards');

test('Claude board replay succeeds in one lookup, with optional expansion and licensed skill read', async () => {
  const { original, arrayOnly, canonical, detail, accessibility } = await replay();
  for (const result of [original, arrayOnly, canonical, detail, accessibility]) {
    assert.ok(!result.isError, result.content[0].text);
  }
  const card = original.structuredContent;
  assert.deepEqual(card, canonical.structuredContent);
  assert.deepEqual(card, arrayOnly.structuredContent);
  assert.equal(card.status, 'ready');
  assert.equal(card.skills[0].id, 'frontend/frontend-design');
  assert.ok(card.skills.some(s => s.id === skill.id));
  assert.match(original.content[0].text, /TypeScript, HTML, CSS/);
  assert.match(original.content[0].text, /card by keyboard/i);
  assert.match(original.content[0].text, /motion/i);
  assert.doesNotMatch(original.content[0].text, /call get_kit/i);
  assert.match(original.content[0].text, /https:/);
  assert.ok(responseBytes(card) <= 2048);
  assert.equal(detail.structuredContent.kitId, card.kitId);
  assert.equal(card.stages[0].check, detail.structuredContent.stages[0].check);
  assert.ok(accessibility.structuredContent.instructions);
  assert.ok(accessibility.structuredContent.notices.some(n => n.file === 'upstream-licenses/LICENSE' && n.content.includes('MIT')));
});

test('normalization keeps limits, order and constraints, and asks about conflicting workflows', () => {
  const card = findKitCards(request);
  assert.deepEqual(getKit({ kitId: card.kitId, request }), getKit({ kitId: card.kitId, request: control }));
  for (const stack of ['a,,b', 'a'.repeat(61), 'x, x', Array.from({length:13}, (_, i) => i).join(','), 7]) {
    assert.throws(() => findKitCards({ ...request, intent: { ...request.intent, stack } }));
  }
  const conflict = findKitCards({ ...request, workflow: 'deploy', intent: { ...request.intent, constraints: ['no-deployment'] } });
  assert.equal(conflict.outcome, 'needs_info');
  assert.ok(conflict.constraints.includes('no-deployment'));
  assert.equal(conflict.skills.length, 0);
  assert.ok(conflict.question);
});

test('a plain brief selects the same accessible motion guidance without framework assumptions', () => {
  for (const input of [request, { task: request.task }]) {
    const card = findKitCards(input);
    assert.equal(card.status, 'ready');
    assert.deepEqual(card.skills.slice(0, 3).map(s => s.id), ['frontend/frontend-design', 'ui-ux/animate', skill.id]);
    assert.equal(card.resources[0].id, 'mdn');
    assert.ok(!card.resources.some(item => item.pricing === 'paid'));
    assert.ok(responseBytes(card) <= 2048);
  }
  const still = findKitCards({ task: 'Design an interactive task board without animation.' });
  assert.ok(!still.skills.some(s => s.id === 'ui-ux/animate'));
});

test('client labels do not change the MCP contract or selection', async () => {
  for (const name of ['chatgpt', 'gemini']) {
    const results = await replay(undefined, name);
    for (const result of Object.values(results)) assert.ok(!result.isError, result.content[0].text);
    assert.deepEqual(results.original.structuredContent, findKitCards(request));
  }
});

test('all three client labels handle ambiguity, partial coverage, offline tasks and unavailable files', async t => {
  const { randomUUID } = require('node:crypto');
  const { handleRequest } = require('../lib/kit-http');
  const fs = require('node:fs');
  const empty = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'kh-empty-'));
  t.after(() => fs.rmdirSync(empty));
  for (const client of ['claude', 'chatgpt', 'gemini']) {
    const call = async (name, args, root) => {
      const res = await handleRequest(new Request('http://localhost/api/mcp', {
        method: 'POST', headers: {'content-type': 'application/json', accept: 'application/json, text/event-stream'},
        body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call',
          params: { name, arguments: { client, eventId: randomUUID(), taskId: randomUUID(), ...args } } }),
      }), root);
      assert.equal(res.status, 200);
      return (await res.json()).result;
    };
    const ambiguous = await call('find_kit', { task: 'Help me with a board' });
    assert.equal(ambiguous.structuredContent.outcome, 'needs_info');
    assert.equal(ambiguous.content[0].text.split('?').length, 2);
    const partial = await call('find_kit', { task: 'Plan my meals for the week', upstream: false });
    assert.equal(partial.structuredContent.status, 'partial');
    const offline = await call('find_kit', { task: 'Plan my meals for the week offline', upstream: true });
    assert.ok(!offline.isError && !offline.structuredContent.discovery);
    const missing = await call('find_kit', request, empty);
    assert.equal(missing.structuredContent.status, 'partial');
    assert.ok(!missing.structuredContent.skills.some(s => s.id === skill.id));
    const read = await call('get_skill', skill, empty);
    assert.equal(read.isError, true);
    assert.doesNotMatch(read.content[0].text, /knackhound fetch|retry/i);
  }
});

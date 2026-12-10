const test = require('node:test');
const assert = require('node:assert/strict');
const { findKit } = require('../lib/task-kit');

const localOnly = { federatedCandidates: () => [] };
const resourceIds = (kit) => kit.resources.map(({ id }) => id);

test('a Postman-style API testing brief routes to the api-data kit with PacketLark', () => {
  const kit = findKit({ task: 'Test my REST API endpoints like Postman: send requests, assert status codes and response shapes, import a Postman collection' }, localOnly);
  assert.notEqual(kit.status, 'no_match');
  assert.ok(resourceIds(kit).includes('packetlark'));
});

test('PacketLark stays eligible when the brief requires open-source tools', () => {
  const kit = findKit({ task: 'Test my REST API endpoints like Postman and import a Postman collection', intent: { budget: 'open-source' } }, localOnly);
  assert.ok(resourceIds(kit).includes('packetlark'));
  assert.ok(!resourceIds(kit).includes('postman'));
});

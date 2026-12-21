'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const ts = require('typescript');
const { summarizeAttempts } = require('../../lib/activity');

// Execute the site adapter with a fake mysql2 driver. No host credentials or connection.
function adapter(connection) {
  const source = fs.readFileSync(require.resolve('../lib/feedback-db.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const db = { async query() {}, async getConnection() { return connection; } };
  const load = id => id === 'mysql2/promise' ? { createPool: () => db } : require(id);
  const exports = {};
  const env = { KNACKHOUND_DB_NAME: 'test', KNACKHOUND_DB_USER: 'test', KNACKHOUND_DB_PASSWORD: 'test' };
  require('node:vm').compileFunction(outputText, ['require', 'exports', 'process'])(load, exports, { env });
  return exports.feedbackDatabase;
}

test('event retries preserve attempts and count each gap and feedback receipt once', async () => {
  const events = new Map(), receipts = new Set();
  let gaps = 0, reports = 0, commits = 0, rollbacks = 0, releases = 0;
  const duplicate = () => { throw Object.assign(new Error('Duplicate'), {code: 'ER_DUP_ENTRY'}); };
  const db = adapter({
    async beginTransaction() {}, async commit() { commits++; }, async rollback() { rollbacks++; },
    release() { releases++; },
    async execute(sql, [id, , payload]) {
      if (sql.includes('kh_events')) {
        if (events.has(id)) duplicate();
        events.set(id, JSON.parse(payload));
      } else if (sql.includes('kh_gaps')) gaps++;
      else if (sql.includes('kh_receipts')) {
        if (receipts.has(id)) duplicate();
        receipts.add(id);
      } else if (sql.includes('kh_reports')) reports++;
      else assert.fail('Unexpected query');
    },
  });
  const day = '2026-12-16';
  const event = { id: randomUUID(), task: randomUUID(), day, source: 'mcp', tool: 'find_kit', status: 'error' };
  assert.equal(await db.saveEvent(event), true);
  assert.equal(await db.saveEvent({ ...event, status: 'ready' }), false);
  const partial = { ...event, id: randomUUID(), status: 'partial', gap: { date: day, status: 'partial', domain: 'frontend', action: 'design' } };
  assert.equal(await db.saveEvent(partial), true);
  assert.equal(await db.saveEvent(partial), false);
  const report = { result: 'useful', date: day };
  const receipt = randomUUID();
  assert.equal(await db.saveReport('outcomes', report, receipt), true);
  assert.equal(await db.saveReport('outcomes', report, receipt), false);
  const summary = summarizeAttempts([...events.values()].reverse());
  assert.deepEqual([summary.attempts, summary.operations, summary.retries, summary.recovered], [4, 2, 2, 1]);
  assert.deepEqual([gaps, reports, commits, rollbacks, releases], [1, 1, 5, 1, 6]);
});

'use strict';

const { AsyncLocalStorage } = require('node:async_hooks');
const { randomUUID } = require('node:crypto');
const scope = new AsyncLocalStorage();
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const valid = value => typeof value === 'string' && uuid.test(value);
const issues = ['wrong_task', 'missing_skill', 'wrong_stack', 'incomplete', 'broken_reference', 'fetch_failed', 'ranking', 'other'];
const clients = ['claude-code', 'claude', 'chatgpt', 'codex', 'cursor', 'gemini', 'windsurf', 'copilot', 'cline'];
const health = { since: new Date().toISOString(), failed: 0, dropped: 0, duplicates: 0, saved: 0 };
function failure(kind = 'failed') {
  health[kind]++;
  if (health[kind] === 1 || health[kind] % 100 === 0) console.warn('KnackHound feedback', kind, health[kind]);
}
const current = () => scope.getStore();
function diagnostics(contract, exclusions) {
  const event = current();
  if (event?.tool !== 'find_kit') return;
  const { extractDomain, extractTools } = require('./atlas-taxonomy');
  const { taskDomains, kindByAction } = require('./intent-contract');
  const domain = contract.domain || extractDomain(contract.task, '', 'unknown');
  event.domain = taskDomains.includes(domain) ? domain : 'unknown';
  const action = contract.requestedActions[0] || contract.deliverables[0]?.kind;
  const known = [...Object.keys(kindByAction), ...Object.values(kindByAction)];
  event.action = known.includes(action) ? action : 'unknown';
  event.tools = extractTools(contract.task).slice(0, 8);
  if (event.action === 'unknown') {
    const verbs = /\b(create|design|review|edit|write|build|fix|debug|plan|summarize|translate|analyze|animate|deploy|test|generate|find|compare|improve)\b/i;
    event.action = contract.task.match(verbs)?.[0].toLowerCase() || 'unknown';
  }
  event.excluded = {};
  for (const { reason } of exclusions) {
    const category = /higher-trust/.test(reason) ? 'lower_rank' :
      /licen[cs]/i.test(reason) ? 'license' : /constraint|forbid|requires|only free/i.test(reason) ? 'constraint' :
      /platform|stack|targets|built for/i.test(reason) ? 'platform' : 'coverage_or_confidence';
    event.excluded[category] = (event.excluded[category] || 0) + 1;
  }
}
function observe(card) {
  const event = current();
  if (!event || event.tool !== 'find_kit') return;
  event.status = card.outcome === 'needs_info' || card.question ? 'needs_info' : card.status;
  event.offered = [...(card.skills || []), ...(card.candidates || []), ...(card.resources || []), ...(card.motion || [])]
    .map(item => typeof item === 'string' ? item : item.id).filter(Boolean).slice(0, 24);
  if (event.status !== 'ready') {
    event.reason = event.status === 'needs_info' ? 'clarification' : event.status === 'partial' ? 'incomplete_coverage' :
      event.offered.length ? 'unverified_candidates' : 'no_candidate';
  }
}
function observeMotion(result) {
  const event = current();
  if (event && result?.matches) {
    event.offered = result.matches.map(item => item.id);
    if (!event.offered.length) event.reason = 'no_motion_match';
  }
  return result;
}
function outcome(record, input) {
  const event = current();
  if (!event) return;
  event.rating = record.result;
  event.picked = record.picked;
  event.used = record.ids;
  event.issues = Array.isArray(input.issues) ? issues.filter(code => input.issues.includes(code)) : [];
  for (const key of ['completed', 'alternativeRequired', 'relevant', 'read']) {
    if (typeof input[key] === 'boolean') event[key] = input[key];
  }
}
async function track(meta, execute) {
  const feedback = require('./feedback');
  const store = feedback.eventStore();
  if (!store) return execute();
  const started = Date.now();
  const event = {
    id: valid(meta.eventId) ? meta.eventId.toLowerCase() : randomUUID(),
    task: valid(meta.taskId) ? meta.taskId.toLowerCase() : randomUUID(),
    day: new Date(started).toISOString().slice(0, 10),
    release: process.env.KNACKHOUND_RELEASE || 'unknown',
    source: meta.source, tool: meta.tool, status: 'ok',
    client: clients.find(name => String(meta.client || '').toLowerCase().includes(name)) || 'unknown',
  };
  return scope.run(event, async () => {
    try {
      const result = await execute();
      // Measure the serialized tool result, never the request or response text.
      if (meta.source === 'mcp' && result) event.resultBytes = Buffer.byteLength(JSON.stringify(result));
      const payload = result?.structuredContent;
      if (payload?.recorded === false || (event.rating && !event.stored && !event.duplicateReport)) event.reason = 'feedback_not_saved';
      if (payload?.delivery === 'metadata-only') event.reason = 'metadata_only';
      if (result?.isError || result?.ok === false) {
        event.status = 'error';
        event.reason ||= result.status >= 500 ? 'server_error' : 'request_failed';
      } else {
        if (meta.tool === 'find_motion') observeMotion(payload);
        if (!event.reason && ['get_skill','get_resource','get_motion','read_skill_file'].includes(meta.tool) &&
          typeof meta.item === 'string' && meta.item.length <= 150) event.item = meta.item;
        if (result instanceof Response) result.headers.set('x-knackhound-task', event.task);
        else if (meta.tool === 'find_kit' && payload && !meta.taskId) {
          const withId = { ...result, _meta: { ...result._meta, taskId: event.task } };
          const bytes = Buffer.byteLength(JSON.stringify(withId));
          if (bytes < 1990) {
            event.resultBytes = bytes;
            return withId;
          }
        }
      }
      return result;
    } catch (error) {
      event.status = 'error';
      event.reason = error?.name === 'TimeoutError' ? 'timeout' : 'server_error';
      throw error;
    } finally {
      event.ms = Date.now() - started;
      try {
        const saved = await store.saveEvent(event);
        health[saved ? 'saved' : 'duplicates']++;
      } catch {
        failure();
      }
    }
  });
}
function http(request, execute) {
  const { pathname, searchParams: params } = new URL(request.url);
  if (!['/api/kit','/api/find-kit','/api/get-kit','/api/feedback'].includes(pathname)) return execute();
  const format = params.get('format');
  let tool = 'find_kit';
  if (pathname === '/api/feedback') tool = 'feedback';
  else if (pathname === '/api/get-kit' || format === 'detail') tool = 'get_kit';
  else if (format === 'handoff' || format === 'lock') tool = format;
  else if (format === 'explain') tool = 'explain_match';
  else if (request.method === 'GET') {
    if (params.has('motionQuery')) tool = 'find_motion';
    else if (params.has('motion')) tool = 'get_motion';
    else if (params.has('resource')) tool = 'get_resource';
    else if (params.has('id')) tool = params.has('file') ? 'read_skill_file' : 'get_skill';
  }
  const item = params.get('motion') || params.get('resource') || params.get('id');
  return track({ tool, item, source: request.headers.get('x-knackhound-site') === '1' ? 'site' : 'http',
    taskId: request.headers.get('x-knackhound-task'), eventId: request.headers.get('idempotency-key') }, execute);
}
// The database returns newest attempts first. A recovery requires a later
// successful call of the same tool, not just the presence of a repeated ID.
function summarizeAttempts(events) {
  const operations = new Map();
  const requests = new Set();
  const failedOperations = new Set();
  const retriedOperations = new Set();
  const summary = { attempts: events.length, errors: 0, clarifications: 0, recovered: 0,
    discovery: { attempts: 0, errors: 0 }, expansion: { attempts: 0, errors: 0 },
    retrieval: { attempts: 0, errors: 0, metadataOnly: 0 }, unlinkedDiscoveries: 0,
    useful: { yes: 0, known: 0 },
    measuredBytes: 0, measuredCalls: 0, completed: { yes: 0, known: 0 }, relevant: { yes: 0, known: 0 } };
  const ratings = new Set();
  for (const e of events) {
    const key = [e.source, e.tool, e.operationId || e.id].join('/');
    const failed = e.status === 'error';
    if (failed) {
      summary.errors++;
      failedOperations.add(key);
    }
    if (operations.has(key)) retriedOperations.add(key);
    if (e.tool === 'find_kit') {
      if (valid(e.task)) requests.add(e.task.toLowerCase());
      else summary.unlinkedDiscoveries++;
    }
    const group = e.tool === 'find_kit' ? summary.discovery : e.tool === 'get_kit' ? summary.expansion :
      ['get_skill', 'get_resource', 'get_motion', 'read_skill_file'].includes(e.tool) ? summary.retrieval : null;
    if (group) {
      group.attempts++;
      if (failed) group.errors++;
      if (group === summary.retrieval && e.reason === 'metadata_only') group.metadataOnly++;
    }
    if (e.status === 'needs_info') summary.clarifications++;
    if (failed && operations.get(key) === 'success') {
      operations.set(key, 'recovered');
      summary.recovered++;
    } else if (!operations.has(key)) {
      operations.set(key, failed ? 'failed' : 'success');
    }
    if (Number.isFinite(e.resultBytes)) {
      summary.measuredBytes += e.resultBytes;
      summary.measuredCalls++;
    }
    if (!e.stored || !e.rating || ratings.has(key)) continue;
    ratings.add(key);
    summary.useful.known++;
    if (e.rating === 'useful') summary.useful.yes++;
    for (const field of ['completed', 'relevant']) {
      if (typeof e[field] !== 'boolean') continue;
      summary[field].known++;
      if (e[field]) summary[field].yes++;
    }
  }
  return { ...summary, requests: requests.size, failedOperations: failedOperations.size,
    retriedOperations: retriedOperations.size, operations: operations.size, retries: events.length - operations.size };
}

module.exports = { summarizeAttempts, current, track, http, diagnostics, observe, observeMotion, outcome, failure, health, issues, valid };

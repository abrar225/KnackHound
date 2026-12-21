'use strict';

const path = require('node:path');
const { WebStandardStreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js');
const { readRequestBody } = require('@modelcontextprotocol/sdk/server/requestBody.js');
const { createServer } = require('../bin/mcp-server');
const delivery = require('./kit-delivery');
const packetlark = require('./packetlark');
const { findMotion, getMotion } = require('./motion-catalog');
const { Readable } = require('node:stream');
const { archive: makeArchive } = require('./kit-archive');
const { findKit, formatKit, explainKit } = require('./task-kit');
const { discoverKitCards, getKit } = require('./kit-cards');
const feedback = require('./feedback');
const { summarize, toJsonLines } = require('./feedback-stats');
const { createHash, timingSafeEqual } = require('node:crypto');

// Compare secrets by hash so length differences leak nothing, and slow guessing: after 10 wrong
// keys in a minute every attempt is refused until the minute ends (no per-person state is kept).
const sameSecret = (given, key) => timingSafeEqual(createHash('sha256').update(String(given)).digest(),
  createHash('sha256').update(String(key)).digest());
const failures = { minute: 0, count: 0 };
const statsAttemptAllowed = () => {
  const minute = Math.floor(Date.now() / 60000);
  if (failures.minute !== minute) Object.assign(failures, { minute, count: 0 });
  return failures.count < 10;
};
const statsFailed = () => { failures.count += 1; };

// A no_match or partial card adds one anonymous gap count (docs/FEEDBACK.md), only when the
// website's operator turned counters on. It never changes or delays the response.
const counted = (input, result) => {
  activity.observe(result);
  feedback.countGap(input, result?.status);
  return result;
};

const text = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers },
});

const activity = require('./activity');
function handleRequest(request, ...options) {
  return activity.http(request, () => dispatch(request, ...options));
}

async function dispatch(request, root = path.resolve(__dirname, '..'), { website = false } = {}) {
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return text('Origin is not allowed.', 403);
  const packetlarkConfig = website ? packetlark.settings(url) : null;
  if (url.pathname === packetlark.metadataPath && request.method === 'GET') {
    return packetlarkConfig ? packetlark.metadata(packetlarkConfig) : text('Unknown endpoint.', 404);
  }
  if (url.pathname === '/api/mcp') {
    if (request.method !== 'POST') return text('Use Streamable HTTP POST for MCP.', 405, { allow: 'POST' });
    let packetlarkAuth;
    if (packetlarkConfig && request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json') {
      const body = await readRequestBody(request, 64 * 1024);
      if (body.tooLarge) return text('MCP request exceeds 64 KiB.', 413);
      request = new Request(request, { body: body.text });
      let payload;
      try { payload = JSON.parse(body.text); } catch { /* The MCP transport handles malformed JSON. */ }
      packetlarkAuth = await packetlark.authorize(request, packetlarkConfig, payload);
      if (packetlarkAuth.response) return packetlarkAuth.response;
    }
    const server = createServer({ remote: true, website, root, endpoint: url.origin, packetlarkConfig, packetlarkAuth });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 64 * 1024,
    });
    try {
      await server.connect(transport);
      return await transport.handleRequest(request);
    } finally {
      await server.close();
    }
  }

  if (['/api/kit', '/api/find-kit', '/api/get-kit'].includes(url.pathname) && request.method === 'POST') {
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return text('Send application/json.', 415);
    const body = await readRequestBody(request, 64 * 1024);
    if (body.tooLarge) return text('Brief exceeds 64 KiB.', 413);
    try {
      const input = JSON.parse(body.text);
      const format = url.searchParams.get('format');
      const json = (data) => Response.json(data, { headers: { 'cache-control': 'no-store' } });
      if (url.pathname === '/api/get-kit' || format === 'detail') return json(getKit(input, { root }));
      if (url.pathname === '/api/find-kit' || format === 'card') return json(counted(input, await discoverKitCards(input, { root, website })));
      if (format === 'explain') return Response.json(explainKit(input, { root }));
      if (format === 'handoff') return text(await delivery.handoffFor(input, root));
      const kit = findKit(input, { root });
      if (format === 'lock') return Response.json(delivery.makeLock(kit, root));
      return Response.json(counted(input, kit), { headers: { 'cache-control': 'no-store' } });
    } catch (error) {
      return text(error.message, 400);
    }
  }
  if (url.pathname === '/api/stats') {
    // The maintainer's view of the feedback data. Off unless KNACKHOUND_STATS_KEY is set (24+ characters).
    const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    if (request.method !== 'GET') return text('Use GET for stats.', 405, { allow: 'GET' });
    const key = process.env.KNACKHOUND_STATS_KEY || '';
    if (key.length < 24) return json({ error: 'Stats are not enabled.' }, 404);
    if (!statsAttemptAllowed()) return json({ error: 'Too many attempts. Try again in a minute.' }, 429);
    const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!sameSecret(given, key)) {
      statsFailed();
      return json({ error: 'Not authorized.' }, 401);
    }
    const days = Math.min(365, Math.max(1, Math.trunc(Number(url.searchParams.get('days'))) || 30));
    const rows = await feedback.readStored(days);
    if (!rows) return json({ error: 'No feedback database is configured.' }, 404);
    if (url.searchParams.get('format') === 'jsonl') {
      return text(toJsonLines(rows), 200, { 'content-type': 'application/x-ndjson; charset=utf-8' });
    }
    return json({ ...summarize(rows, { days }), attempts: activity.summarizeAttempts(rows.events || []), events: rows.events || [], truncated: rows.truncated || false,
      health: { ...activity.health, enabled: Boolean(feedback.eventStore()) } });
  }
  if (url.pathname === '/api/feedback') {
    if (request.method !== 'POST') return text('Use POST for feedback.', 405, { allow: 'POST' });
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return text('Send application/json.', 415);
    const body = await readRequestBody(request, 16 * 1024);
    if (body.tooLarge) return text('Feedback exceeds 16 KiB.', 413);
    try {
      const { type, ...input } = JSON.parse(body.text);
      if (type === 'suggestion') {
        return Response.json(await feedback.deliver(feedback.buildSuggestion(input), { kind: 'suggestions' }),
          { headers: { 'cache-control': 'no-store' } });
      }
      if (type !== 'outcome') return text('type must be outcome or suggestion.', 400);
      return Response.json(await delivery.reportOutcome(input, undefined, 'site'), { headers: { 'cache-control': 'no-store' } });
    } catch (error) {
      return text(error.message, 400);
    }
  }
  if (request.method !== 'GET') return text('Use GET for discovery.', 405, { allow: 'GET' });
  if (url.pathname === '/' || url.pathname === '/llms.txt') {
    return text([
      '# KnackHound', '',
      '> KnackHound is a source-traceable catalog of agent skills, developer resources and Motion Playbook examples.', '',
      '## Browse the catalog', '',
      ...(website ? [
        '- [Agent skills](' + url.origin + '/skills): reusable instructions with source and licensing information.',
        '- [Developer resources](' + url.origin + '/resources): tools, libraries and reference links.',
        '- [Motion Playbook](' + url.origin + '/playbook): animation examples, attribution and implementation prompts.',
        '- [Connect over MCP](' + url.origin + '/mcp): connection instructions for compatible AI clients.',
      ] : [
        '- [Agent task map](https://github.com/abrar225/KnackHound/blob/main/llms.txt)',
        '- [Developer resources](https://github.com/abrar225/KnackHound/blob/main/docs/RESOURCES.md)',
        '- [Motion Playbook catalog](https://github.com/abrar225/KnackHound/blob/main/catalog/motion-playbook.json)',
      ]), '',
      '## Retrieve a kit or an example', '',
      'Motion Playbook: call find_motion with a visual brief and get_motion with an exact ID.',
      'HTTP: GET /api/kit?motionQuery=<URL-encoded brief> or /api/kit?motion=<exact ID>&format=markdown.',
      'Send the smallest description of the deliverable that preserves the user’s constraints.',
      'MCP clients: connect to ' + url.origin + '/api/mcp and call find_kit (never clone or install into the project).',
      'Web readers: GET ' + url.origin + '/api/kit?task=<URL-encoded brief>.',
      'Compact lookup: POST the routing request to /api/kit?format=card. Expand one kitId with POST /api/kit?format=detail and its kitId and request.',
      'For a clarification, reuse the brief with &workflow=<chosen ID> or refine the task.',
      'Read one selected skill at /api/kit?id=<exact ID>. Add &file=<relative path> for one supporting file.',
      'Add &format=handoff for a size-capped text kit with instructions and verification checks.',
      'Read one resource at /api/kit?resource=<id>. Use format=explain for match evidence.',
    ].join('\n'));
  }
  if (url.pathname !== '/api/kit') return text('Unknown endpoint.', 404);
  const params = url.searchParams;
  const json = (data) => Response.json(data, { headers: { 'cache-control': 'no-store' } });
  try {
    if (params.has('motionQuery')) return json(activity.observeMotion(findMotion({ query: params.get('motionQuery') })));
    if (params.has('motion')) {
      const entry = getMotion(params.get('motion'));
      if (!entry) return text('Unknown Motion Playbook ID.', 404);
      return params.get('format') === 'markdown'
        ? text([entry.prompt, '## Source and license', entry.license, entry.attribution, ...entry.links.map(({ label, url }) => '[' + label + '](' + url + ')')].filter(Boolean).join('\n\n'))
        : json(entry);
    }
    if (params.has('resource')) {
      const entry = delivery.getResource(params.get('resource'));
      return entry ? json(entry) : text('Unknown resource.', 404);
    }
    if (params.has('id')) {
      if (params.get('format') === 'archive') {
        if (params.has('file')) return text('Choose one skill ID for an archive.', 400);
        const id = params.get('id');
        const archive = await makeArchive(id, root);
        const slug = id.split('/').at(-1).replace(/[^a-z0-9._-]/gi,'_');
        return new Response(Readable.toWeb(Readable.from(archive)), { headers: {
          'content-type': 'application/gzip', 'content-disposition': 'attachment; filename="' + slug + '.tar.gz"',
        } });
      }
      const entry = await delivery.getSkill(params.get('id'), params.get('file') ?? undefined, root);
      if (entry.delivery === 'metadata-only') {
        if (activity.current()) activity.current().reason = 'metadata_only';
        return json(entry);
      }
      if (params.get('format') !== 'markdown') return json(entry);
      return text(entry.content ?? [entry.id, entry.provenance.license,
        entry.provenance.origin === 'federated' ? entry.provenance.upstream.url : entry.provenance.upstream ? entry.provenance.upstream.url + '/tree/' + entry.provenance.upstream.commit + (entry.provenance.upstream.path === '.' ? '' : '/' + entry.provenance.upstream.path) :
          entry.provenance.url || ('https://github.com/abrar225/KnackHound/blob/main/' + entry.provenance.sourcePath), '', entry.instructions, ...(entry.notices || []).map(n => n.content)].join('\n'));
    }
    const input = { task: params.get('task') || '', ...(params.has('workflow') ? { workflow: params.get('workflow') } : {}), stack: params.get('stack') || '' };
    if (params.get('format') === 'card') return json(counted(input, await discoverKitCards(params.get('upstream') === 'false' ? { ...input, upstream: false } : input, { root, website })));
    if (params.get('format') === 'explain') return json(explainKit(input, { root }));
    if (params.get('format') === 'handoff') return text(await delivery.handoffFor(input, root));
    const kit = counted(input, findKit(input, { root }));
    return params.get('format') === 'markdown' ? text(formatKit(kit, (id) => url.origin + '/api/kit?id=' + encodeURIComponent(id) + '&format=markdown')) : json(kit);
  } catch (error) {
    return text(error.code ? 'Catalog file unavailable.' : error.message, error.code === 'ENOENT' ? 404 : 400);
  }
}

module.exports = { handleRequest, _resetStatsLimit: () => Object.assign(failures, { minute: 0, count: 0 }) };

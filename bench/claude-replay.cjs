'use strict';

// Reproduce the visible December 16 tool calls over MCP, without a model or a live account.
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const { handleRequest } = require('../lib/kit-http');
const { randomUUID } = require('node:crypto');
const request = {
  task: 'Creative productivity tool for a designer or developer: a visual kanban or roadmap with animated progress, reusable motion components, and accessible interaction.',
  workflow: 'design',
  intent: {
    actions: ['design', 'feature', 'architecture'],
    deliverables: ['interactive board', 'animated progress visuals'],
    domain: 'frontend', stack: 'TypeScript, HTML, CSS',
  },
};
const control = { task: request.task, intent: { ...request.intent, stack: ['TypeScript', 'HTML', 'CSS'] } };
const skill = { id: 'ui-ux/fixing-accessibility', compact: true };

async function replay(root, clientName = 'claude', port, timing = {}) {
  const client = new Client({ name: clientName, version: 'replay' });
  const taskId = randomUUID();
  const call = async (step, name, args) => {
    const started = performance.now();
    const result = await client.callTool({ name, arguments: { ...args, client: clientName, taskId, eventId: randomUUID() } });
    timing[step] = performance.now() - started;
    return result;
  };
  try {
    const url = new URL('http://127.0.0.1/api/mcp');
    if (port) url.port = String(Number(port));
    else url.hostname = 'localhost';
    await client.connect(new StreamableHTTPClientTransport(url, port ? {} :
      { fetch: (url, init) => handleRequest(new Request(url, init), root) }));
    const original = await call('original', 'find_kit', request);
    const arrayOnly = await call('arrayOnly', 'find_kit', { ...request, intent: control.intent });
    const canonical = await call('canonical', 'find_kit', control);
    const detail = await call('detail', 'get_kit', { kitId: canonical.structuredContent?.kitId, request });
    const accessibility = await call('accessibility', 'get_skill', skill);
    return { original, arrayOnly, canonical, detail, accessibility };
  } finally {
    await client.close();
  }
}

const timing = {};
if (require.main === module) replay(undefined, 'claude', process.argv[2], timing).then(results => {
  for (const [name, result] of Object.entries(results)) {
    const text = result.content[0].text;
    console.log(name, result.isError ? 'FAILED' : 'ok', Buffer.byteLength(JSON.stringify(result)), 'result bytes', timing[name].toFixed(1) + ' ms',
      result.isError || name === 'original' ? text : result.structuredContent?.kitId || result.structuredContent?.id);
  }
  if (Object.values(results).some(result => result.isError)) process.exitCode = 1;
});
module.exports = { replay, request, control, skill };

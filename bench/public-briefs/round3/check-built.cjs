'use strict';

// Run from the repository root after preparing the mirror and building the site.
const assert = require('node:assert/strict');
const path = require('node:path');
const {prioritySkills} = require('../../../lib/everyday');
const {listFederated} = require('../../../lib/federation');
const approved = new Map(listFederated().map(entry => [entry.id, entry]));
const origin = 'http://127.0.0.1:38473';
process.chdir(path.resolve(__dirname, '../../../site'));
Object.assign(process.env, {
  KNACKHOUND_ORIGIN:origin, KNACKHOUND_SITE_URL:origin,
  KNACKHOUND_GAP_COUNTERS:'0', KNACKHOUND_FEEDBACK_DB:'0', KNACKHOUND_UPSTREAM_SEARCH:'0',
});
let network = 0;
global.fetch = async () => { network++; throw Error('No network allowed'); };
const route = path.resolve('.next/server/app/api/mcp/route.js');
const post = require(route).routeModule.userland.POST;
const trace = new Set(require(route+'.nft.json').files.map(file=>path.basename(file)));

async function check() {
  const pins = new Set();
  for (const id of prioritySkills) {
    const entry = approved.get(id);
    assert.ok(entry, id);
    for (const hash of [entry.checksum, ...entry.licenseEvidence.map(file => file.sha256)]) {
      assert.ok(trace.has(hash), 'Missing build pin for '+id);
      pins.add(hash);
    }
    const res = await post(new Request(origin+'/api/mcp', {
      method:'POST', headers:{'content-type':'application/json', accept:'application/json, text/event-stream'},
      body:JSON.stringify({jsonrpc:'2.0', id:1, method:'tools/call',
        params:{name:'get_skill', arguments:{id, compact:true}}}),
    }));
    assert.equal(res.status,200);
    const {result} = await res.json();
    assert.ok(result && !result.isError,id);
    const item = result.structuredContent;
    assert.equal(item.id,id);
    assert.notEqual(item.delivery,'metadata-only');
    assert.ok(item.notices?.length,id);
  }
  assert.equal(network,0);
  console.log(prioritySkills.length,'offline skill reads with notices,',pins.size,'distinct build pins.');
}
check().catch(error=>{console.error(error);process.exitCode=1;});

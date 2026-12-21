'use strict';

// Optional follow-on checks. No downloaded instructions are executed or stored.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [baseline,candidate,output,network] = process.argv.slice(2);
const roots = [baseline,candidate].map(root=>path.resolve(root));
const {rows} = JSON.parse(fs.readFileSync(path.join(output,'paired.json')));
const {listFederated, githubUrl} = require(path.join(roots[0],'lib/federation'));
const allowed = new Set();
for (const s of listFederated()) {
  for (const file of [s.upstream.path, ...s.licenseEvidence.map(e=>e.path)]) {
    allowed.add(githubUrl(s.upstream.repo,s.upstream.commit,file,true));
  }
}
// Both arms see the same signed-off revision. Cache a single bounded raw response
// per pin for this experiment only. Both servers still validate checksums and notices.
const nativeFetch = global.fetch;
const pins = new Map();
global.fetch = async (url,init) => {
  assert.ok(allowed.has(url) && (!init.method || init.method === 'GET'));
  if (!pins.has(url)) pins.set(url, (async () => {
    if (network !== '--read-pins') throw Error('Offline check');
    const res = await nativeFetch(url, {...init,redirect:'error'});
    if (!res.ok) throw Error('HTTP '+res.status);
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > 65536) throw Error('Oversized pin');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  })());
  return new Response(await pins.get(url));
};

async function audit(root,arm) {
  const handle = require(path.join(root,'lib/kit-http')).handleRequest;
  const tasks = new Map();
  for (const row of rows.filter(r=>r.arm===arm && !r.error)) {
    const c = JSON.parse(row.result).structuredContent;
    if (c.kitId) tasks.set('expand/'+row.id,['get_kit',{kitId:c.kitId,request:JSON.parse(row.args)}]);
    const id = c.skills[0]?.id || c.candidates?.[0]?.id;
    if (id) tasks.set(id,['get_skill',{id,compact:true}]);
    for (const r of c.resources) tasks.set(r.id,['get_resource',{id:r.id}]);
  }
  const results = {};
  for (const [key,[name,args]] of tasks) {
    const body = JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});
    const started = performance.now();
    try {
      const res = await handle(new Request('http://localhost/api/mcp',{method:'POST',body,
        headers:{accept:'application/json, text/event-stream','content-type':'application/json'}}),root);
      const {result,error} = await res.json();
      const data = result?.structuredContent;
      if (error || result?.isError || !res.ok) throw Error('Technical failure');
      assert.equal(data?.kitId || data?.id,args.kitId || args.id);
      if (name==='get_skill') {
        assert.notEqual(data.delivery,'metadata-only');
        if (args.id.startsWith('federated/')) assert.ok(data.notices?.length);
      }
      results[key] = {name,ok:true,ms:performance.now()-started};
    } catch (e) {
      results[key] = {name,ok:false,technical:e.message==='Technical failure'};
    }
  }
  return results;
}
(async()=>{
  const before = await audit(roots[0],0);
  const after = await audit(roots[1],1);
  const failed = (await Promise.allSettled([...pins.values()])).filter(x=>x.status==='rejected');
  console.log('Unique external files needed',pins.size,'unavailable',failed.length);
  for (const entries of [before,after]) {
    for (const name of ['get_kit','get_skill','get_resource']) {
      const items = Object.keys(entries).filter(key=>entries[key].name===name);
      const common = items.filter(key=>before[key] && after[key]);
      console.log(name,items.filter(k=>entries[k].ok).length,'/',items.length,'common',common.filter(k=>entries[k].ok).length,'/',common.length);
    }
  }
  fs.writeFileSync(path.join(output,network==='--read-pins'?'online.json':'offline.json'), JSON.stringify({before,after},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});

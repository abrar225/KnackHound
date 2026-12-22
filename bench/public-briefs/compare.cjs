'use strict';

// Run after freezing both roots and labels. Outputs contain public prompts, keep outside git.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const hash = text => createHash('sha256').update(text).digest('hex');
const [baseline, candidate, panelFile, output] = process.argv.slice(2);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const raw = fs.readFileSync(panelFile);
// Each panel must be disjoint from every earlier release, including supplements.
const panels = new Map([
  ['bca737f9bb44e0ee3bf3e5bdfb5fe80408b5a670878404491dc8bdc3f91b663c', '.'],
  ['0dda4eb73b0d7c21870f7660f76d69dc01341473dbc47fdd1569e9409213afe1', 'round3'],
  ['3b1234ff0f4d6c86f7d9e48a7e4be3e0bf10cec03c0f5d4c06cc4c9bd2214a37', 'round3/focused'],
  ['17ba268369b70969a05e4ee3920565f57b7b0084d17287bcf29b305f5f3ee281', 'round4'],
  ['4702e0b7913339f218dac12d5867224504461c59fe38f8ed3d8f8e655e653191', 'round4/focused'],
  ['4beade124648959b6fcf0b95469289e6356878e23d3c2795fd4f330c5e716aa5', 'round6'],
  ['f94186eca195aa316c71a96317199d52bc29e1dd52b4313c825394a2dea8ec3f', 'round6/focused'],
  ['f60c294f6b3041533123b63d92013ce2f41660491816e585c96d1fa0395f5c66', 'round7'],
  ['783dc3e10d846e7606c1c9c2f4c4232de4748b0baeaf6c51319b599a3003fed0', 'round7/independent'],
  ['182a065c5d670577442413fd15fd10b02113776e1658e60eea943cb13e79be3e', 'round8'],
  ['dd69c91e884fefbfaec9b268b77a19e44901e8b4488e6cac41896a8eaba1d81b', 'round8/comparison'],
  ['88f8806149eb2db870cf1f53aecc51b37ed9e20fb1eeaed45ae80d7f59663080', 'round8/target'],
  ['b3006d5a88c2bb534575d9cd5c25f5af5e6e49cd9636c0d062fdf44086ba6909', 'round8/fresh'],
  ['b50f6fceb2d6eb1000bf52cb9c39a8fded8480e939ddd1444b15eef0b0876104', 'round8/titles'],
]);
const folder = panels.get(hash(raw));
assert.ok(folder, 'Unknown panel checksum');
const panel = JSON.parse(raw);
const labels = read(path.join(__dirname, folder, 'labels.json'));
for (const previous of panels.values()) {
  if (previous === folder) break;
  const seen = read(path.join(__dirname, previous, 'labels.json'));
  for (const row of panel) assert.ok(!seen[row.id], 'Reused public request: ' + row.id);
}
const roots = [baseline, candidate].map(dir => path.resolve(dir));
assert.notEqual(...roots);
const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const existing = new Set(['briefs', 'universal'].flatMap(name =>
  read(path.join(roots[0], 'bench/scorecard', name + '.json')).groups.flatMap(g => g.briefs.map(normalize))));
for (const {id, category, task} of panel) {
  assert.equal(labels[id].category, category);
  assert.ok(labels[id].action && Array.isArray(labels[id].accept));
  assert.ok(!existing.has(normalize(task)), 'Duplicate of an existing benchmark: ' + id);
}
for (const file of ['catalog/federated/snapshot.json','registry/skills.json']) {
  const pins = roots.map(root => hash(fs.readFileSync(path.join(root, file))));
  assert.equal(...pins);
}
const handlers = roots.map(root => require(path.join(root, 'lib/kit-http')).handleRequest);
async function call(arm, task) {
  const args = JSON.stringify({task, upstream: false});
  const body = JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'find_kit', arguments:JSON.parse(args)}});
  const started = performance.now();
  try {
    const res = await handlers[arm](new Request('http://localhost/api/mcp', {method:'POST',body,
      headers:{accept:'application/json, text/event-stream','content-type':'application/json'}}), roots[arm]);
    const {result, error} = await res.json();
    if (!res.ok || error || result?.isError || !result?.structuredContent) throw Error(error?.message || 'Tool error');
    return {ms:performance.now()-started, args, result: JSON.stringify(result)};
  } catch (error) {
    return {ms:performance.now()-started, args, error:error.message};
  }
}
function inspect(row) {
  const result = row.result && JSON.parse(row.result);
  const c = result?.structuredContent || {};
  const ids = items => (items || []).map(x => typeof x === 'string' ? x : x.id);
  const primary = [...ids(c.skills), ...ids(c.candidates), ...ids(c.resources)];
  const alt = (c.alternatives || []).flatMap(a => [...ids(a.skills), ...ids(a.resources)]);
  const top = [...new Set([...primary, ...alt])].slice(0,5);
  const guidance = [c.question, ...(c.stages || []).map(s=>s.check), c.followUp].filter(Boolean).join(' ');
  const review = hash(row.id + JSON.stringify([primary,guidance])).slice(0,12);
  return { ...row, status:c.status, top, primary, guidance, review };
}
async function main() {
  const rows = [];
  const warmup = [];
  for (const arm of [0,1]) warmup.push((await call(arm, 'Write an email to the team')).ms);
  for (const [index,{id, category, task}] of panel.entries()) {
    if (labels[id].exclude) continue;
    for (const arm of index % 2 ? [1,0] : [0,1]) {
      rows.push(inspect({index,id,category,arm,...await call(arm,task)}));
    }
  }
  const reviews = new Map();
  for (const {review,index,guidance,primary} of rows) reviews.set(review, {index,review,guidance,primary});
  const write = (name, data) => fs.writeFileSync(path.join(output,name+'.json'), JSON.stringify(data,null,2)+'\n');
  write('review', [...reviews.values()].sort((a,b) => a.index-b.index || a.review.localeCompare(b.review)));
  write('paired', {warmup,rows});
  const board = [];
  for (const root of roots) {
    const {replay} = require(path.join(root,'bench/claude-replay.cjs'));
    const timing = {};
    const results = await replay(root,'claude',undefined,timing);
    board.push({timing, results:Object.fromEntries(Object.entries(results).map(([k,v]) => [k,JSON.stringify(v)]))});
  }
  write('board', board);
  console.log(rows.length,'find_kit attempts and',reviews.size,'distinct blinded cards.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

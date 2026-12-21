'use strict';
// Repeat the workload in explicit offline mode. Never follow a returned URL.
const path = require('node:path');
const fs = require('node:fs');
const [baseline, candidate, output] = process.argv.slice(2);
const {rows} = JSON.parse(fs.readFileSync(path.resolve(output, 'paired.json')));
let network = 0;
global.fetch = async () => { network++; throw Error('Network disabled'); };

async function audit(root,arm) {
  const {discoverKitCards}=require(path.resolve(root,'lib/kit-cards'));
  const {getSkill}=require(path.resolve(root,'lib/kit-delivery'));
  const stats={requests:0,offered:0,distinct:0,failed:0,resources:0,network:0};
  const ids=new Set();
  network=0;
  for(const r of rows.filter(row=>row.arm===arm)){
    const task=JSON.parse(r.args).task+' Offline only.';
    const card=await discoverKitCards({task},{root:path.resolve(root),website:true,env:{}});
    stats.requests++;
    stats.resources+=card.resources.length;
    const id=card.skills[0]?.id || card.candidates?.[0]?.id;
    if(id){ids.add(id);stats.offered++;}
  }
  stats.distinct=ids.size;
  for (const id of ids) {
    try {
      const result=await getSkill(id,undefined,path.resolve(root));
      if(result.delivery==='metadata-only'||result.id!==id ||
          (id.startsWith('federated/') && !result.notices?.length)) stats.failed++;
    } catch { stats.failed++; }
  }
  stats.network=network;
  return stats;
}
(async()=>{
  const before = await audit(baseline,0);
  const after = await audit(candidate,1);
  console.log(JSON.stringify({before,after}));
  if(after.failed || after.resources || after.network) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

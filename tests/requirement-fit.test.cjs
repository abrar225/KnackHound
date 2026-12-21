'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {findKitCards, getKit, responseBytes, discoveryResult} = require('../lib/kit-cards');
const first = c => (c.skills[0] || c.candidates?.[0] || c.resources[0])?.id.split('/').at(-1);

for (const [task, id, action] of [
  ['Create an LLM prompt that generates a SQL query for a given schema', 'sql-queries', /dialect/],
  ['Protect my Django web app against SQL injection', 'django-security', /parameter/i],
  ['Verify access control in a web app', 'security-and-hardening', /roles/],
  ['Design a CAD macro for interactive drawings', undefined, /API/],
  ['What are the building blocks for a scalable website?', 'system-design-primer', /traffic/],
  ['How do I read and understand a difficult research paper?', 'paper-deep-reading', /terms/],
  ['Make a prep sheet for an engineering interview', 'interview-prep-generator', /role/],
  ['Create a recipe with these ingredients for two people without cheese', 'food-guide-recipes', /without cheese/],
  ['What is a quick low-carb dinner on a budget?', 'food-guide-recipes', /low-carb/],
  ['How should I recover between strength workouts at the gym?', 'fitness-basics', /recovery/i],
  ['Compare two ways of performing push-ups', 'nhs-strength', /technique/i],
  ['Make a morning exercise routine at home with no equipment', 'activity-planner', /no equipment/],
]) test('match the requested output for '+task,()=>{
  const request={task};
  const c=findKitCards(request);
  assert.equal(c.status,'partial');
  assert.equal(first(c),id);
  assert.match(discoveryResult(c).content[0].text,action);
  assert.ok(responseBytes(c)<=2048);
  assert.match(getKit({kitId:c.kitId,request}).stages[0].check,action);
});

test('do not turn incidental or negated vocabulary into recommendations',()=>{
  for (const task of ['Write a nursery rhyme about a pancake recipe','Build a cooking app for vegan recipes','Give me exercises for playing guitar','Write a poem about a workout','A recipe for success in a job interview','Generate a recipe for a mosquito trap','Design a recipe website','Summarize my research paper']) {
    const c=findKitCards({task});
    assert.ok(!c.resources.some(r=>/recipe|meal-planning|fitness-basics|activity-planner|nhs-strength/.test(r.id)),task);
    assert.notEqual(first(c),'paper-deep-reading');
  }
  assert.equal(first(findKitCards({task:'How do I write a scientific paper?'})),'scientific-writing');
  assert.equal(first(findKitCards({task:'Find scientific papers on reading skills'})),'scientific-db-openalex-database');
});

test('a compact no-match omits the original brief and keeps requirements and licenses',()=>{
  const task='Tell me how to knit a green scarf with a cable pattern';
  const c=findKitCards({task});
  assert.equal(c.status,'no_match');
  assert.ok(!JSON.stringify(c).includes(task));
  for(const candidate of c.candidates||[])assert.ok(candidate.license && candidate.reason);
});

test('combined requests keep the two different activities and offline constraints',()=>{
  const task = 'Plan my weekly meals and strength exercises at home';
  const c = findKitCards({task});
  assert.deepEqual(c.resources.map(r=>r.id), ['meal-planning','nhs-strength']);
  assert.ok(responseBytes(c)<=2048);
  assert.deepEqual(findKitCards({task:task+' offline only'}).resources,[]);
});

for (const [task,id,match] of [
  ['How do you use dynamic programming to solve the knapsack problem, and what are some ways to optimize the algorithm’s performance?', 'socratic-tutor', /base case/],
  ['Describe the research on urban transport', 'scientific-db-openalex-database', /citation/],
  ['Compare vegan protein sources', 'fooddata-central', /100 g/],
  ['What are the benefits of walking every day?', 'fitness-basics', /ability/],
  ['Give a cake recipe in grams without butter', 'food-guide-recipes', /substitute.*butter/],
]) test('task-specific guidance for '+task,()=>{
  const c=findKitCards({task});
  assert.equal(c.status,'partial');
  assert.equal(first(c),id);
  assert.match(c.stages[0].check,match);
  assert.ok(responseBytes(c)<=2048);
});

test('fitness topics respect the requested output',()=>{
  const c=findKitCards({task:'Write landing page copy for my yoga studio'});
  assert.equal(c.status,'ready');
  assert.ok(!c.resources.some(r=>r.id==='fitness-basics'));
});

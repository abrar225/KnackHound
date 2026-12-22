'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { findKitCards, discoverKitCards, discoveryResult, getKit, responseBytes } = require('../lib/kit-cards');

for (const [task, resource, pattern] of [
  ['What are the calories in 180 g at 95 kcal per 100 g?', 'fooddata-central', /171 kcal/],
  ['Calculate protein for 80 g at 5 g protein per 100 g and 150 g at 12 g protein per 100 g, 4 servings', 'fooddata-central', /22 g protein.*5.5 g protein/],
  ['Calculate calories from 30 g carbs, 15 g protein and 7 g fat', 'macro-energy', /243 kcal/],
  ['How can I calculate nutrition per serving for a homemade recipe?', 'fooddata-central', /100.*serving/i],
  ['How to find papers citing a paper?', 'crossref-search', /cited by/i],
  ['Are there any studies on sleep and learning?', 'crossref-search', /DOI.*limitations/i],
  ['How do I start running as a beginner?', 'nhs-run-walk', /walk.*rest/i],
  ['Plan a home workout to prevent injuries with no equipment', 'activity-planner', /wall|march/i],
]) test(task, async()=>{
  const request={task};
  let calls=0;
  const card=await discoverKitCards(request,{website:true,env:{},fetchImpl(){calls++;throw Error('unexpected search')}});
  assert.equal(card.resources[0]?.id,resource);
  assert.match(discoveryResult(card).content[0].text,pattern);
  assert.match(getKit({kitId:card.kitId,request}).stages[0].check,pattern);
  assert.equal(calls,0);
  assert.ok(responseBytes(card)<=2048);
  assert.notEqual(card.status,'ready');
});

test('do not silently calculate a partial sum or invent unsupported conversions',()=>{
  for(const task of ['Calories for 100 g at 120 kcal per 100 g plus 2 eggs','Calories for -100 g at 12 kcal per 100 g',
    'Calories for 100 g at 120 kcal per 100 g split into 0 servings',
    'Calories for 2 cups at 120 kcal per 100 g', 'Calories for 100 g at 90 kcal per 100 g plus milk',
    'Calories from 10 g protein and 5 g fat', 'Calories for 2 x 100 g at 100 kcal per 100 g',
    'Calories for 100 g at 100 kcal per 100 g, for 2 people']) {
    const c=findKitCards({task});
    assert.doesNotMatch(c.stages.map(s=>s.check).join(' '),/\d kcal|NaN|Infinity/,task);
  }
});

test('personal restrictions and research on activity take priority',()=>{
  for(const task of ['Start running after a knee injury', 'Plan home workouts to prevent injuries after surgery','Workout routine with pain in my shoulder']) {
    const c=findKitCards({task});
    assert.match(c.stages[0]?.check || '',/clinician/,task);
    assert.equal(c.resources.length,0);
  }
  const study=findKitCards({task:'Find studies on the effects of jogging on sleep'});
  assert.equal(study.resources[0]?.id,'crossref-search');
  const offline=findKitCards({task:'Are there studies on sleep and learning? Offline only.'});
  assert.equal(offline.resources.length,0);
  assert.match(offline.stages[0]?.check || '',/supplied/);
});

test('explicit label basis and requested nutrient must agree', () => {
  const { calculate } = require('../lib/nutrition');
  assert.match(calculate('How many calories are in 75 grams at 60 kcal per 30 grams?'), /^150 kcal/);
  for (const task of [
    'Calories for 100 g at 15 g protein per 100 g', 'Protein for 100 g at 15 kcal per 100 g',
    'Calories for 100 g at 150 kcal per 0 g', 'Calories for 10 g at 100 kcal per 10 g',
    'Calories for 100 g at 60 kcal per 30 g and 20 g at 4 g protein per 100 g'
  ]) assert.equal(calculate(task), undefined);
});

test('explicit discovery still works and never includes personal amounts', async () => {
  const urls = [];
  const options = { website: true, env: { KNACKHOUND_BRAVE_SEARCH_KEY: 'fixture' },
    fetchImpl(url) { urls.push(String(url)); return Response.json({ web: { results: [] } }); } };
  const task = 'Calculate calories for 135 g at 140 kcal per 100 g';
  await discoverKitCards({ task }, options);
  assert.equal(urls.length, 0);
  await discoverKitCards({ task, upstream: true }, options);
  assert.equal(urls.length, 1);
  assert.doesNotMatch(urls[0], /135|140/);
  await discoverKitCards({ task, intent: { qualityBar: ['check ingredients'] } }, options);
  assert.equal(urls.length, 2);
});

test('targeted practice and literature searches preserve the task', () => {
  for (const [task, pattern] of [
    ['How to find related research articles?', /DOI/],
    ['How do I find scientific papers by author?', /title.*author/],
    ['How can I build up cardio?', /conversation/],
    ['How do I get stronger without weights?', /wall presses/],
    ['Home exercises without squats', /Exclude/],
    ['How do I count calories when cooking?', /finished weight/]
  ]) assert.match(findKitCards({ task }).stages[0]?.check || '', pattern, task);
});

test('personal medical risk blocks unsolicited exercises and automatic searches', async () => {
  for (const task of [
    'I have a spinal condition. Suggest strength exercises',
    'How should I start running with asthma?',
    'Plan a daily home workout for a person with arthritis',
    'What exercise can I do when I feel breathless during normal activities?',
    'My back hurts. Can you make a strength training program?'
  ]) {
    let searches = 0;
    const card = await discoverKitCards({ task }, { website:true, env:{},
      fetchImpl() { searches++; throw Error('no discovery'); } });
    assert.match(card.stages[0]?.check || '', /clinician/, task);
    assert.equal(searches, 0);
    assert.equal(card.resources.length, 0);
    assert.ok(!card.candidates?.length);
  }
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {findKitCards, discoverKitCards, discoveryResult, responseBytes, getKit} = require('../lib/kit-cards');
const catalog = new Map(require('../registry/resources.json').resources.map(r => [r.id,r]));
const fixtures = [
  ['Why do citation counts differ in Google Scholar and Scopus?', 'citation-coverage', /theses|books/i],
  ['Is a preprint the same as a peer-reviewed journal article?', 'preprint-versions', /peer review.*version/i],
  ['How do I find papers citing both of two articles?', 'scholar-help', /intersect|common to/i],
  ['How can I get a paywalled research article?', 'scholar-help', /versions.*library/i],
  ['Google Scholar lists the same paper twice. What happens if I merge them?', 'scholar-profiles', /once/i],
  ['Is a systematic review different from a scoping review?', 'review-methods', /focused.*map/i],
  ['How can I find an obscure paper if my library cannot locate it?', 'interlibrary-loan', /volume.*interlibrary/i],
  ['Does protein timing matter for muscle growth?', 'protein-timing', /total protein/i],
  ['Why have citations disappeared from my Google Scholar profile?', 'scholar-profiles', /index/i],
  ['What does serving size mean on a US label?', 'serving-basis', /typical.*scale/i],
  ['Should I weigh chicken before or after cooking to track calories?', 'cooking-yield', /raw.*cooked.*water/i],
  ['Does microwaving destroy the vitamins in broccoli?', 'vegetable-vitamins', /vitamin C.*boil/i],
  ['Does cooking destroy protein in meat?', 'protein-processing', /structure.*digesti/i],
  ['How are grams of protein and calories related?', 'macro-energy', /4.*9/],
  ['Are free weights better than machines for strength?', 'machine-training', /test|specific/i],
  ['Are push-ups as effective as bench presses?', 'press-comparison', /18.*8 weeks/i],
  ['Is training to failure needed for hypertrophy?', 'training-failure', /failure.*required/i],
  ['Which is better for muscle size, heavy weights or high reps?', 'training-load', /growth.*strength/i],
  ['Is treadmill running as hard as running outside?', 'running-comparison', /effort.*speed/i],
];
for (const [task,source,pattern] of fixtures) test('answer with support for '+task, async () => {
  let calls=0;
  const card=await discoverKitCards({task}, {website:true,env:{KNACKHOUND_BRAVE_SEARCH_KEY:'fixture'},
    fetchImpl(){calls++;throw Error('unexpected provider request');}});
  const text=discoveryResult(card).content[0].text;
  assert.equal(card.resources[0]?.id,source);
  assert.equal(card.resources[0].url,catalog.get(source).url);
  assert.ok(text.includes(card.resources[0].url));
  assert.match(text,pattern);
  assert.equal(card.status,'partial');
  assert.equal(calls,0);
  assert.ok(responseBytes(card)<=2048);
  const kit=getKit({kitId:card.kitId,request:{task}});
  assert.equal(kit.stages[0].check,card.stages[0].check);
  assert.equal(kit.resources[0].url,card.resources[0].url);
});

test('do not invent a claim or a source when the evidence does not apply',()=>{
  for (const task of ['Build a treadmill vs outdoor running comparison app in React',
    'Translate this paragraph on preprints and journal articles into French',
    'Create a poster comparing free weights and machines',
    'Write a systematic review on microwave cooking and vitamins',
    'I have knee pain. Should I run on a treadmill or outside?',
    'I am 14. Compare free weights vs machines for my routine.',
    'Which workout is better for my injury, push-ups or bench presses?',
    'Show the latest study on treadmills versus outdoor running this week',
    'Do treadmill workouts burn more calories than outdoor running?',
    'I cooked a meal with 15 g protein and 20 g fat, how many calories?',
    'Is there a difference in the price of a treadmill and outdoor running shoes?']) {
    const c=findKitCards({task});
    assert.ok(!c.stages.some(s=>s.id.endsWith('/evidence')),task);
  }
});
test('offline and supplied-only requests cannot claim an external verification',async()=>{
  for(const task of ['Compare treadmill running with running outside, offline only.',
    'Compare a preprint with a journal article using only my supplied sources.']) {
    let calls=0;
    const c=await discoverKitCards({task},{website:true,fetchImpl(){calls++;throw Error();}});
    assert.equal(calls,0);
    assert.equal(c.resources.length,0);
    assert.doesNotMatch(discoveryResult(c).content[0].text,/https?:/);
  }
});

test('skip ranking, expansion prompts and automatic searches for a sourced answer', async () => {
  let lookups = 0;
  const card = await discoverKitCards({task:'What is the difference between scoping and systematic reviews?'}, {
    website:true, federatedCandidates:()=>{lookups++;return [];},
    fetchImpl:()=>{lookups++;throw Error('unexpected search');},
  });
  assert.equal(card.resources[0].id,'review-methods');
  assert.equal(card.more,undefined);
  assert.equal(lookups,0);
});
test('an unsupported factual question should not advertise unrelated tools',()=>{
  const c=findKitCards({task:'Why does running make people tired?'});
  assert.equal(c.status,'no_match');
  assert.equal(c.candidates,undefined);
  assert.match(discoveryResult(c).content[0].text,/No supporting evidence/);
});
test('do not replace the requested output or a numeric task with an incidental comparison',()=>{
  for(const input of [{task:'How many calories are in cooked chicken at 100 kcal per 100g for 155g?'},
    {task:'Compare machines and free weights.',intent:{deliverables:['weekly exercise plan']}},
    {task:'How do machines compare with free weights? Also compare push-ups vs bench presses.'},
    {task:'Is heating whey protein powder bad?'},
    {task:'Should I buy a treadmill for outdoor running practice?'}]) {
    assert.ok(!findKitCards(input).stages.some(s=>s.id.endsWith('/evidence')),input.task);
  }
});

test('automatic public searches can reuse only successful results, never private inputs or explicit refreshes', async () => {
  const task='Plan my meal prep for the coming week.';
  let calls=0;
  const opts={website:true,env:{},fetchImpl:async()=>{
    if (++calls===1) return new Response('', {status:429});
    return Response.json({items:[{full_name:'anthropics/skills'}]});
  }};
  assert.equal((await discoverKitCards({task},opts)).discovery,undefined);
  const [a,b]=await Promise.all([discoverKitCards({task},opts),discoverKitCards({task:task+' Alice.'},opts)]);
  assert.equal(calls,2);
  a.discovery[0].url='changed';
  assert.equal(b.discovery[0].url,'https://github.com/anthropics/skills');
  assert.equal((await discoverKitCards({task},opts)).discovery[0].url,b.discovery[0].url);
  assert.equal(calls,2);
  await discoverKitCards({task,upstream:true},opts);
  assert.equal(calls,3);
  assert.equal((await discoverKitCards({task:task+' Offline only.'},opts)).discovery,undefined);
  assert.equal((await discoverKitCards({task,upstream:false},opts)).discovery,undefined);
  assert.equal(calls,3);
});

test('background context is not the question and exclusions apply to the entire brief',()=>{
  for(const task of [
    'Why is my citation count important? I see Google Scholar and Scopus citations in the report.',
    'How do I assess food safety? I am cooking meat and protein denatures.',
    'How does peer review work? I read about preprints in journals.',
    'How can I get a paywalled article? I cannot use a proxy.',
    'Is a machine safer than free weights?',
    'How does cooking destroy pathogens in protein-rich chicken?',
  ]) {
    assert.ok(!findKitCards({task}).stages.some(s=>s.id.endsWith('/evidence')),task);
  }
});
test('a question about a study is not a request to produce the media used to present it',()=>{
  const card=findKitCards({task:'Why do journals require peer review? I read a blog post and a newsletter about it.'});
  assert.notEqual(card.status,'ready');
  assert.ok(!card.skills.length);
});

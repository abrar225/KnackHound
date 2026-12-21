'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { findKitCards, discoveryResult, responseBytes, discoverKitCards, getKit } = require('../lib/kit-cards');
const first = card => (card.skills[0] || card.candidates?.[0])?.id;
const guidance = card => discoveryResult(card).content[0].text;

test('academic search, evidence appraisal and a rewrite call for different work', () => {
  for (const [task, skill, action] of [
    ['Find peer-reviewed studies on flexible working with citations', /openalex/, /DOI/i],
    ['Assess the methodology and limitations of this research paper', /scholar-evaluation/, /methods/i],
    ['Prepare a literature review on student engagement', /literature-review/, /inclusion/i],
    ['Summarize the findings of this paper', /research-summarizer/, /claims/i],
  ]) {
    const card = findKitCards({ task });
    assert.match(first(card) || '', skill, task);
    assert.match(guidance(card), action);
    assert.ok(responseBytes(card) <= 2048);
  }
  const bio = findKitCards({ task: 'Write a short speaker bio for a conference' });
  assert.match(guidance(bio), /role/i);
  assert.doesNotMatch(first(bio) || '', /meeting|handout/);
  const mail = findKitCards({task:'Rewrite this email to my manager without changing the dates'});
  assert.equal(mail.resources[0]?.id, 'purdue-email');
  assert.match(guidance(mail), /dates/i);
});

test('personal planning keeps exclusions, schedules and known budget in the visible answer', () => {
  for (const [task, id, must] of [
    ['Plan low budget school lunches for two children for a week', 'meal-planning', /cost/i],
    ['Create a vegetarian meal plan without peanuts', 'meal-planning', /peanuts/i],
    ['Plan a workout with no equipment at home', 'activity-planner', /no equipment/i],
    ['I need a gym routine for beginners three days a week', 'activity-planner', /three days/i],
    ['Create a grocery list for dinners this week', 'meal-planning', /shopping|grocery/i],
    ['Suggest recipes I can make with chicken, rice and spinach', 'food-guide-recipes', /ingredients/i],
  ]) {
    const card = findKitCards({ task });
    assert.equal(card.resources[0]?.id, id, task);
    assert.match(guidance(card), must);
    assert.doesNotMatch(first(card) || '', /quickbooks|incident|software|k2f-menu/);
    assert.notEqual(card.status, 'ready');
  }
  const together = findKitCards({task: 'Create a meal plan and an exercise routine'});
  assert.deepEqual(together.resources.map(r=>r.id), ['meal-planning','activity-planner']);
  assert.equal(together.stages.length,2);
  assert.ok(responseBytes(together) <= 2048);
});

test('ask only a material question, avoid network for sensitive or explicitly local tasks', async () => {
  let calls = 0;
  const opts = { website:true, env:{}, fetchImpl(){ calls++; throw Error('do not call'); } };
  for (const task of ['Do research', 'Help with my writing', 'I need a fitness plan', 'Help with meal planning']) {
    const card = await discoverKitCards({ task },opts);
    assert.equal(card.outcome,'needs_info',task);
    assert.equal(guidance(card).split('?').length,2);
    assert.equal(first(card), undefined);
  }
  for (const task of ['Create a vegetarian meal plan without peanuts offline', 'Plan school lunches using local sources only',
    'Make a meal plan for someone with diabetes', 'I need an exercise plan after knee surgery']) {
    const card = await discoverKitCards({task},opts);
    assert.notEqual(card.status,'ready');
    if (/diabetes|surgery/.test(task)) assert.match(guidance(card), /clinician|dietitian/i);
    if (/offline/.test(task)) assert.equal(card.resources.length,0);
  }
  assert.equal(calls,0);
  assert.ok(!findKitCards({task:'Build a workout planner app in React'}).resources.some(r=>r.id==='activity-planner'));
});

test('personal constraints survive expansion and explicit structured requirements', () => {
  const input = {task:'Plan school lunches', intent:{domain:'health-lifestyle', qualityBar:['vegetarian','nut-free'], budget:'free'}};
  const card = findKitCards(input);
  assert.ok(card.kitId);
  const expanded = getKit({kitId:card.kitId,request:input});
  for(const term of ['vegetarian','nut-free']) {
    assert.match(guidance(card), new RegExp(term,'i'));
    assert.ok(expanded.stages.some(s=>s.check.toLowerCase().includes(term)));
  }
});

test('negated outputs, explicit local evidence and strength training stay separate', async () => {
  const workout = findKitCards({task:'No meal plan, just a workout routine'});
  assert.deepEqual(workout.resources.map(r => r.id), ['activity-planner']);
  assert.equal(findKitCards({task:'Plan strength training exercises for beginners'}).resources[0].id, 'nhs-strength');
  const local = findKitCards({task:'Find peer-reviewed studies using local sources only'});
  assert.equal(first(local), undefined);
  assert.match(guidance(local), /supplied sources/);
  let calls = 0;
  const options = {website:true,env:{},fetchImpl(){calls++; throw Error('no external discovery');}};
  await discoverKitCards({task:'Write a professional email to my colleague'},options);
  assert.equal(calls,0);
});

test('a supplied deliverable answers a vague brief and ordinary writing avoids marketing defaults', () => {
  const paper = findKitCards({task:'Do research', intent:{deliverables:['Literature review on city transit']}});
  assert.match(first(paper), /literature-review/);
  const meal = findKitCards({task:'Help with meal planning',intent:{qualityBar:['vegetarian','nut-free']}});
  assert.match(guidance(meal), /nut-free/);
  const email = findKitCards({task:'Write a polite email to my landlord about a repair'});
  assert.equal(email.resources[0].id, 'purdue-email');
  assert.equal(first(email),undefined);
  assert.match(first(findKitCards({task:'Rewrite this paragraph in simpler words'})), /editing-standards/);
  assert.equal(findKitCards({task:'Turn my lecture notes into a study guide'}).resources[0].id, 'study-strategies');
});

test('technical homonyms require context and educational guidance addresses the material', () => {
  for (const task of ['Quiz me on instrument flight rules', 'Give me pilot exam practice questions on instrument readings',
    'Help me study biology with flashcards', 'Turn my lecture notes into a study guide']) {
    const card = findKitCards({task});
    assert.match(first(card) || '', /socratic-tutor/, task);
    assert.notEqual(card.status, 'ready');
    assert.match(guidance(card), /answer|recall/i);
  }
  assert.notEqual(findKitCards({task:'Help me with a musical instrument'}).status,'ready');
  assert.match(first(findKitCards({task:'Instrument our backend service with OpenTelemetry'})), /observability/);
});

test('distinguish evidence search, writing support and grant evidence from document generation', () => {
  for(const [task,slug,check] of [
    ['Is there scientific evidence for meditation?', /openalex/, /verify/i],
    ['Give me a bibliography on medieval France', /openalex/, /DOI/i],
    ['How should I write a scientific paper?', /scientific-writing/, /journal/i],
    ['Draft a grant proposal for a nonprofit', /deep-research/, /funder/i],
    ['Write a short bio for my conference talk', /editing-standards/, /role/i],
  ]) {
    const card=findKitCards({task});
    assert.match(first(card)||'',slug,task);
    assert.match(guidance(card),check);
    assert.notEqual(card.status,'ready');
  }
});

test('recipe and training choices stay distinct from coding exercises and food apps', () => {
  for(const [task,id] of [
    ['Recommend some quick dinners for two adults','food-guide-recipes'],
    ['What can I cook with potatoes and carrots?','food-guide-recipes'],
    ['What exercises can I do to build core strength?', 'nhs-strength'],
    ['Suggest a warmup for running before my workout','activity-planner'],
  ]) {
    const c=findKitCards({task});
    assert.equal(c.resources[0]?.id,id,task);
    assert.equal(first(c),undefined);
  }
  for(const task of ['Give me Python practice exercises','Build a recipe database','Design a workout app in React'])
    assert.ok(!findKitCards({task}).resources.some(r=>['food-guide-recipes','activity-planner','nhs-strength'].includes(r.id)));
});

test('narrow implementation questions receive a directly usable check', () => {
  for(const [task,check] of [
    ['How can I center a div with CSS?', /flex|grid/i],
    ['How can I secure a REST API endpoint?', /permission/i],
    ['How do I tell if my Python program is CPU bound?', /profile/i],
    ['Write a SQL query to find the top ten customers by sales', /group/i],
    ['Design a logo for my bakery', /small/i],
  ]) assert.match(guidance(findKitCards({task})),check,task);
});

test('topic references and technical terms respect context', () => {
  for(const [task,id] of [
    ['How can I get in shape?', 'fitness-basics'],
    ['Please suggest healthy recipes for two adults','healthy-recipes'],
    ['How do I check the credibility of sources?', 'evaluate-sources'],
    ['How to center a div using CSS?', 'css-centering'],
  ]) {
    const card=findKitCards({task});
    assert.equal(card.resources[0]?.id,id,task);
    assert.ok(responseBytes(card)<=2048);
  }
  const special=findKitCards({task:'What healthy recipes can I cook for someone with diabetes?'});
  assert.match(guidance(special), /dietitian/i);
  assert.deepEqual(special.resources,[]);
});

test('mirror preparation rejects unknown or restricted pins before touching the network', async () => {
  const {prepare}=require('../scripts/prepare-mirror.cjs');
  let calls=0;
  for(const id of ['federated/anthropics/skills/doc-coauthoring','federated/no/such/skill']) {
    await assert.rejects(prepare([id],async()=>{calls++}),/Unknown or restricted/);
  }
  assert.equal(calls,0);
});

test('learner requests take precedence over technical subject words', () => {
  for (const task of ['Teach me to write Python functions','How do I learn to drive?','How to study for my biology exam']) {
    assert.match(first(findKitCards({task})) || '', /socratic-tutor/);
  }
  assert.match(first(findKitCards({task:'Write a job application email'})),/writing-persuasive-emails/);
  assert.equal(findKitCards({task:'I need help researching'}).outcome,'needs_info');
});

test('offline constraints also cover developer workflows, alternatives and expanded kits', () => {
  for (const task of ['Make a new website offline only', 'Build a React website using local sources only']) {
    const request = {task};
    const card = findKitCards(request);
    assert.ok(card.constraints.includes('no-cloud'));
    assert.deepEqual(card.resources, []);
    for (const alt of card.alternatives || []) assert.deepEqual(alt.resources || [], []);
    for (const item of [card, ...(card.alternatives || [])]) {
      if (!item.kitId) continue;
      const expanded = getKit({kitId:item.kitId, request});
      assert.deepEqual(expanded.resources, []);
      assert.ok(expanded.stages.every(s => !s.resources.length));
    }
  }
  assert.ok(findKitCards({task:'Make a new website'}).resources.length);
});

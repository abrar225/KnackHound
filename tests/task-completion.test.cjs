'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { findKitCards, discoveryResult, discoverKitCards, getKit, responseBytes } = require('../lib/kit-cards');

for (const [task, required] of [
  ['How can I find articles that cite an older paper?', [/cited by/i, /passage/i]],
  ['How do I find the most influential papers in my field?', [/review/i, /citation/i, /bias|age|older/i]],
  ['How do I find a paper from a citation without a title?', [/author/i, /year/i, /page/i]],
  ['How do I find out if my research idea is new?', [/synonyms/i, /novelty/i]],
  ['How can I follow recent papers in my field?', [/alert/i, /preprint/i]],
  ['What does serving size on a food label mean?', [/recommend/i, /divide|÷/i]],
  ['My label per 100g lists carbs 20 g, protein 6 g and fat 3 g. Energy 135 kcal. How many calories?', [/131 kcal/, /135 kcal/, /100 g/]],
  ['I ate 75 grams. The label says 180 calories per 100 g. How many calories did I eat?', [/135 kcal/]],
  ['The label says 210 kcal per 70g. I used 25g. How many calories?', [/75 kcal/]],
  ['How do I track calories in cooked recipes?', [/water/i, /oil|fat/i, /finished weight/]],
  ['I need a site for nutritional information on foods', [/FoodData Central/]],
  ['I read this site and need a vegetarian diet plan for work', [/vegetarian/i, /lunch/i]],
  ['Make a 12 minute bodyweight workout at home for strength and mobility', [/12 min/, /squat/i, /stretch|turn/i, /rest/i]],
  ['Is a race training plan necessary if I already run 5k for fitness?', [/no race|optional/i, /easy/i, /rest/i]],
  ['What is a simple beginner calisthenics routine without equipment?', [/wall presses/i, /squat/i, /week/i]],
]) test('first response and expansion answer '+task, () => {
  const request = { task };
  const card = findKitCards(request);
  const text = discoveryResult(card).content[0].text;
  for (const pattern of required) assert.match(text, pattern);
  assert.ok(responseBytes(card) <= 2048);
  assert.equal(getKit({kitId:card.kitId,request}).stages[0].check,card.stages[0].check);
});

test('ambiguous nutrition input never produces a guessed calorie total', () => {
  for (const task of [
    'My label says 10g carbs, 10g protein, 5g fat and 5g fat. Calories?',
    'Label per 20 g gives 25 g carbs, 5 g protein and 2 g fat. How many calories?',
    'Label per 100g gives 25g carbs, 5g protein and 2g fat. I ate half a bag. Calories?',
    'Label says 100 kcal per 100 g. I ate 50g plus a banana. Calories?',
    'Label says 100 kcal per 100 g. I ate 50g and 70g. Calories?',
    'Label says 100 kcal per 100 g. I ate -50g. Calories?',
    'A label says fat 10g protein, 15g carbs and 90g of other food per 200 g. Calories?',
    'Label says 80 kcal per 100 g. I ate 40g + an apple. Calories?',
    'Label says 100 kcal per 100 g. I ate 50g twice. Calories?',
    'Label says 100 kcal per 100 g. I ate 1,500g. Calories?',
    'The label says fat 4g, carbs 5g, protein 6g per serving and 12g sugar. Calories?',
  ]) assert.doesNotMatch(findKitCards({task}).stages[0]?.check || '', /\d+ kcal/, task);
});

test('exclude movements and avoid adult routines for children or clinical requests', () => {
  for (const task of ['A 15 minute home workout with no squats','Beginner home workout for children','Bodyweight training with a knee injury']) {
    const check = findKitCards({task}).stages[0]?.check || '';
    assert.doesNotMatch(check,/wall presses|shallow squats|sit-to-stands/i);
    assert.match(check,/exclude|clinician|age/i);
  }
});

test('citation metadata uses a separate approved identifier and never forwards the brief', async () => {
  const request = { task: 'Verify the DOI of a paper for confidential-project', verifyDoi:'10.1234/abc.1' };
  const calls = [];
  let doi = request.verifyDoi;
  const opts = { website:true, env:{KNACKHOUND_CROSSREF_LOOKUP:'1'}, async fetchImpl(url, opts) {
    calls.push(url);
    assert.equal(opts.redirect, 'error');
    return Response.json({status:'ok',message:{DOI:doi,title:['A Study'],published:{'date-parts':[[2021]]},abstract:'untrusted'}});
  }};
  const card = await discoverKitCards(request, opts);
  assert.deepEqual(calls,['https://api.crossref.org/works/10.1234/abc.1']);
  assert.match(discoveryResult(card).content[0].text,/A Study.*2021/);
  assert.doesNotMatch(JSON.stringify(card),/untrusted|confidential/);
  assert.ok(responseBytes(card)<=2048);
  assert.notEqual(card.status,'ready');
  assert.ok(getKit({kitId:card.kitId,request}));
  doi='10.1234/other';
  const mismatch=await discoverKitCards(request,opts);
  assert.doesNotMatch(JSON.stringify(mismatch),/A Study/);
  assert.match(discoveryResult(mismatch).content[0].text,/unverified/i);
  for (const input of [{...request,upstream:false}, {...request,task:request.task+' offline only'},
    {...request,task:'Verify the DOI of my paper about my medical diagnosis'}, {task:request.task}]) await discoverKitCards(input,opts);
  await discoverKitCards(request,{...opts,env:{}});
  assert.equal(calls.length,2);
  assert.throws(()=>findKitCards({...request,verifyDoi:'10.1234/../private?x'}));
});

test('time limits and negative instructions override a default session', () => {
  const check = task => findKitCards({task}).stages[0]?.check || '';
  assert.match(check('A 15-minute home workout for beginners'), /15 min.*3 min.*9 min.*3 min/);
  assert.doesNotMatch(check('A three minute home workout'), /10 min/);
  assert.doesNotMatch(check('A 15 minute at home workout, no wall presses'), /wall presses/);
  assert.doesNotMatch(check('A seated workout without standing'), /squats|marching/);
  assert.doesNotMatch(check('Home exercise routine without marching'), /marching/);
  assert.doesNotMatch(check('Home exercise routine for a 9 year old'), /wall presses/);
  assert.doesNotMatch(check('Home workout for building muscle with no squats'), /shallow squats/);
  assert.match(check('I am a software engineer and need a diet chart for work'), /lunch/i);
  assert.match(check('Find papers that use another paper as a basis to implement a classifier'), /cited by/i);
  assert.ok(findKitCards({task:'Design a food label for a local bakery'}).skills.length);
});

test('metadata lookup is bounded and fails closed without additional searches', async () => {
  for (const payload of [new Response('',{status:429}), Response.json({status:'ok',
    message:{DOI:'10.1111/test',title:['<script>invalid</script>'],published:{'date-parts':[[2020]]}}}),
    new Response('{malformed')]) {
    let count=0;
    const c=await discoverKitCards({task:'Verify a DOI',verifyDoi:'10.1111/test'},
      {website:true,env:{KNACKHOUND_CROSSREF_LOOKUP:'1'},fetchImpl:async()=>{count++;return payload;}});
    assert.equal(count,1);
    assert.equal(c.citation,undefined);
    assert.match(discoveryResult(c).content[0].text,/DOI unverified/);
  }
});

test('age signals protect younger users regardless of the age format', async () => {
  for(const age of ['I’m 13','I am 16','age: 14','aged 11','I am a 15-year-old','I am seventeen','my child']) {
    let calls=0;
    const c=await discoverKitCards({task:age+'. Suggest a home workout.'},{website:true,env:{},fetchImpl(){calls++;}});
    assert.equal(calls,0);
    assert.match(c.stages[0].check,/age/);
    assert.doesNotMatch(c.stages[0].check,/squats|wall presses/);
  }
  assert.match(findKitCards({task:'I am 32. Suggest a 15 min home workout.'}).stages[0].check,/15 min/);
});

test('understand food data questions without mistaking packaging or a page for the deliverable', () => {
  for(const task of ['Do calories on the packaging include the peel?', 'How do I use the nutrition values from this page to count calories?', 'I eat raw vegetables. How many calories do I eat each day?']) {
    const c=findKitCards({task});
    assert.notEqual(c.status,'ready');
    assert.ok(c.resources.some(x=>x.id==='fooddata-central'),task);
  }
  for(const task of ['Design packaging for a sweet potato snack','Build a website to track calories','Create a nutrition facts label in Figma']) {
    assert.ok(!findKitCards({task}).resources.some(x=>x.id==='fooddata-central'),task);
  }
});

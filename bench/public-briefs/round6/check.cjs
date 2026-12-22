'use strict';
// Run independently of find_kit. No HTTP requests or model calls leave this process.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [base, candidate, panelFile, output] = process.argv.slice(2);
const panel = JSON.parse(fs.readFileSync(panelFile));
const cases = [
  ['Calories for 125 g at 200 kcal per 100 g', '250 kcal'],
  ['How many calories are in 75 grams at 60 kcal per 30 grams?', '150 kcal'],
  ['Calories for 12.5 g at 20 kcal per 100 g', '2.5 kcal'],
  ['Calculate protein for 150 g at 12 g protein per 100 g, 3 servings', '18 g protein', '6 g protein'],
  ['Calculate fiber for 120 g at 8 g fiber per 100 g, 4 servings', '9.6 g fiber', '2.4 g fiber'],
  ['Calories for 90 g at 40 kcal per 30 g and 70 g at 15 kcal per 35 g, 2 servings', '150 kcal', '75 kcal'],
  ['Calories for 100 g at 0 kcal per 100 g', '0 kcal'],
  ['Calculate calories from 1 g fat, 2 g protein, 7 g carbs', '45 kcal'],
  ['Calculate calories from 20 g carbohydrates, 4.5 g fat and 10 g protein, 2 servings', '160.5 kcal', '80.25 kcal'],
  ['Calculate calories from 75 g carbohydrates, 6 g protein and 15 g fat', '459 kcal'],
];
async function run(dir) {
  const root = path.resolve(dir);
  const { discoverKitCards, discoveryResult } = require(path.join(root, 'lib/kit-cards'));
  async function inspect(task) {
    let searches = 0;
    const card = await discoverKitCards({ task }, {root, website:true,
      env:{ KNACKHOUND_UPSTREAM_SEARCH:'auto', KNACKHOUND_BRAVE_SEARCH_KEY:'local-fixture' },
      fetchImpl: async () => {
        searches++;
        return Response.json({web:{results:[]},items:[]});
      }});
    const result = discoveryResult(card);
    return { searches, result:JSON.stringify(result), text:result.content[0].text };
  }
  const requests = [];
  for (const {id,category,task} of panel) requests.push({id,category,...await inspect(task)});
  const calculations = [];
  for (const [task,total,portion] of cases) {
    const response = await inspect(task);
    const expected = total + ' total' + (portion ? ', ' + portion + ' per serving' : '.');
    calculations.push({ ...response, correct:response.text.split('\n').some(line=>line.startsWith(expected)) });
  }
  return { requests, calculations };
}
(async()=>{
  const before = await run(base);
  const after = await run(candidate);
  fs.writeFileSync(output, JSON.stringify({before,after},null,2));
  for (const {requests,calculations} of [before,after]) {
    const calls = rows => rows.reduce((sum,r)=>sum+r.searches,0);
    console.log('search attempts',calls(requests),'/',requests.length, 'math searches',calls(calculations),
      'correct totals',calculations.filter(c=>c.correct).length,'/',cases.length);
  }
  assert.ok(after.calculations.every(c=>c.correct));
})().catch(e=>{console.error(e);process.exitCode=1;});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { findKitCards, responseBytes } = require('../lib/kit-cards');

const examples = [
  ['Teach me how to calculate percentages', 'socratic-tutor', 'study-strategies'],
  ['Write an email about a lesson to my professor', null, 'purdue-email'],
  ['Prepare a quarterly sales presentation', 'pptx', 'powerpoint-help'],
  ['Proofread this paragraph for clarity', 'copy-editing'],
  ['Draft a cover letter for this job posting', 'cover-letter-generator'],
  ['Plan a go-to-market launch campaign', 'go-to-market'],
  ['Write a video script for a tutorial', 'writing-video-scripts'],
  ['Summarize the findings of this paper', 'research-summarizer'],
  ['Plan my meal prep for the coming week.', null, 'meal-planning'],
  ['Review a contract for IP clauses', 'ip-clause-review'],
];
for (const [task, skill, resource] of examples) test('everyday output: ' + task, () => {
  const card = findKitCards({ task });
  const ids = [...card.skills, ...card.candidates || []].map(item => item.id);
  if (skill) assert.equal(ids[0]?.split('/').at(-1), skill);
  if (resource) assert.equal(card.resources[0]?.id, resource);
  assert.ok(!ids.some(id => /spec-driven-development|call-prep|cold-email/.test(id)));
  assert.ok(responseBytes(card) <= 2048);
});

test('everyday matches respect ambiguity, platform and offline constraints', () => {
  assert.match(findKitCards({ task: 'Help me with a board' }).question, /board/i);
  assert.equal(findKitCards({ task: 'Teach me how to use Excel' }).candidates[0].id.split('/').at(-1), 'socratic-tutor');
  assert.ok(!findKitCards({ task: 'Plan my meals offline only' }).resources.length);
  assert.ok(!findKitCards({ task: 'Build a meal planning app with React' }).resources.some(r => r.id === 'meal-planning'));
  assert.ok(!findKitCards({ task: 'Prepare a presentation in Google Slides' }).resources.some(r => r.id === 'powerpoint-help'));
});

test('input material does not override the requested output', () => {
  for (const task of ['Turn meeting notes into an engineering decision record',
    'Draft a job description from our meeting transcript', 'Turn slides into a lesson plan']) {
    const card = findKitCards({ task });
    assert.ok(!card.stages.some(s => /meeting-summary|powerpoint-slides/.test(s.id)));
  }
  const slides = findKitCards({task: 'Turn a cover letter into a presentation'});
  assert.ok(!slides.candidates?.some(s => s.id.endsWith('/cover-letter-generator')));
});

test('everyday guidance distinguishes a brief or outline from finished media and an editable file', () => {
  for (const [task, id] of [
    ['Draft a design brief for a book cover', 'design-brief'],
    ['Make a video outline for a three-minute tutorial', 'writing-video-scripts'],
    ['Plan a paid ad campaign for a new cafe', 'paid-ads-strategy'],
    ['Turn my notes into an editable Word document', 'docx'],
  ]) {
    const card = findKitCards({ task });
    assert.equal(card.candidates?.[0]?.id.split('/').at(-1), id, task);
    assert.notEqual(card.status, 'ready');
    assert.ok(!card.resources.some(r => r.id === 'ffmpeg'));
  }
  assert.ok(!findKitCards({task:'Plan an ad campaign with no ad spend'}).candidates?.some(s=>s.id.includes('paid-ads-strategy')));
});

test('reference-only requests return a useful link and explain the missing coverage', () => {
  for (const [task, id] of [
    ['Make a weekly schedule for work and study', 'weekly-planner'],
    ['Help me create a weekly workout plan', 'activity-planner'],
    ['Draft a polite letter to my landlord requesting a repair', 'business-letter'],
  ]) {
    const card = findKitCards({task});
    assert.equal(card.resources[0]?.id, id, task);
    assert.ok(card.gaps.some(text => /skill/i.test(text)));
    assert.ok(!card.skills.length && !card.candidates?.length);
  }
});

test('reviewing a body of evidence is different from summarizing one paper', () => {
  const systematic = findKitCards({task: 'Review published studies for a systematic review of classroom sizes'});
  assert.notEqual(systematic.candidates?.[0].id.split('/').at(-1), 'research-summarizer');
  const editing = findKitCards({task: 'Proofread my essay and check the flow of its argument'});
  assert.equal(editing.candidates[0].id.split('/').at(-1), 'editing-standards');
});

test('offline kits only offer community entries whose instructions and notices are readable locally', () => {
  const { getFederatedSkill, readMirror } = require('../lib/federation');
  for (const task of ['Teach me percentages offline', 'Build an Excel spreadsheet offline', 'Study plan for an exam offline']) {
    const card = findKitCards({task});
    for (const {id} of [...card.skills, ...card.candidates || []]) {
      if (!id.startsWith('federated/')) continue;
      const entry = getFederatedSkill(id);
      assert.ok([entry.checksum, ...entry.licenseEvidence.map(e => e.sha256)].every(hash => entry.mirror.includes(hash) && readMirror(hash)));
    }
  }
});

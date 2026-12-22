'use strict';

// Each statement has one supporting catalog record. Require all the concepts
// for the comparison and reject a different outcome or a competing question.
const rules = [
  {
    source: 'citation-coverage',
    needs: [/\bgoogle scholar\b/, /\b(?:scopus|web of science|wos)\b/, /\b(?:citations?|cited|coverage|index(?:es|ing)?)\b/],
    answer: 'Counts differ with coverage. A 252-field study found more citations in Scholar, including theses and books. Compare the same works, index and date.',
  },
  {
    source: 'scholar-profiles',
    needs: [/\bgoogle scholar\b/, /\b(?:merge\w*|duplicate (?:entries|articles?|records?|papers?|citations?|versions?)|duplicates|twice|two versions|same (?:paper|article))\b/],
    answer: 'Merge duplicate versions in your Scholar profile. A work citing both counts once, so the merged citation total can be smaller than the sum.',
  },
  {
    source: 'scholar-profiles',
    needs: [/\bgoogle scholar\b/, /\b(?:citations?|cited)\b/, /\b(?:missing|disappeared|dropped|lower|wrong|lost|update\w*|decreas\w*)\b/],
    exclude: /\b(?:obscure|inaccessible|scopus|web of science|wos)\b/,
    answer: 'Scholar recomputes citations from its index. Check for split records and whether the citing paper is still indexed. Editing a profile cannot set the count.',
  },
  {
    source: 'scholar-help',
    needs: [/\b(?:cit(?:e|es|ing)|cited by)\b/, /\b(?:both|multiple|combination|simultaneously|two|several)\b/, /\b(?:papers?|articles?|works?|publications?)\b/],
    answer: 'Open “Cited by” for each paper in Scholar. Intersect lists by DOI or normalized title in a spreadsheet. Verify all references in each hit. Missing records can hide matches.',
  },
  {
    source: 'scholar-help',
    needs: [/\b(?:papers?|articles?|journals?|publications?)\b/, /\b(?:paywall\w*|full[ -]?text|access to|cannot access|free copy)\b/],
    exclude: /\b(?:publish|policy|fees?|legal|copyright|costs?|price|charges?|access only)\b|\b(?:cannot|can['’]t|without|unable|no|not|don['’]t)\b.{0,60}\b(?:access|library|libraries|campus|proxy|vpn|credentials?)\b/,
    answer: 'Search the exact title in Scholar. Check PDF links and “All versions” for a public copy, use library links only if authorized. Match author and year before citing.',
  },
  {
    source: 'interlibrary-loan',
    needs: [/\b(?:papers?|articles?|journals?|publications?)\b/, /\b(?:inaccessible|obscure|library|libraries)\b/, /\b(?:find|locate|access|obtain|borrow|retrieve)\b/],
    exclude: /\b(?:publish|policy|fees?|legal|copyright|paywall\w*|full[ -]?text|free copy)\b/,
    answer: 'Verify title, venue, volume and pages against later citations. Give that record to your library and request an interlibrary loan or copy. Availability depends on the holding library.',
  },
  {
    source: 'preprint-versions',
    needs: [/\b(?:pre[ -]?prints?|arxiv|biorxiv|medrxiv)\b/, /\b(?:journals?|versions?|publish\w*|peer[ -]?review\w*|cit(?:e|ing|ations?))\b/],
    exclude: /\b(?:legal|copyright|license|journal policy|rejected|acceptance|priority|ethical|etiquette|allowed|plagiarism|submission fee)\b/,
    answer: 'A preprint can precede peer review. Check for a linked journal version and compare the result you rely on. Cite the version used and label any preprint explicitly.',
  },
  {
    source: 'review-methods',
    needs: [/\bscoping\b/, /\bsystematic\b/, /\breviews?\b/],
    answer: 'A systematic review synthesizes evidence for a focused question. A scoping review maps the range of evidence and gaps. Both can use systematic searches.',
  },
  {
    source: 'running-comparison',
    needs: [/\btreadmills?\b/, /\b(?:outside|outdoors?|overground|road|street|track|real life)\b/, /\b(?:run\w*|jog\w*|pace|speed)\b/],
    exclude: /\b(?:calories|burn\w*|weight loss|injur\w*|knee|shoes?|price|buy|buying|purchase|walk(?:ing)?|sprint\w*|marathon plan)\b/,
    answer: 'Neither is always harder. Relative to outdoor running, perceived treadmill effort varied with speed, lower at slower submaximal speeds and higher at faster ones. Compare at similar effort.',
  },
  {
    source: 'machine-training',
    needs: [/\b(?:free weights?|barbells?|dumbbells?)\b/, /\bmachines?\b/],
    exclude: /\b(?:calories|injur\w*|stabilizers?|price)\b/,
    answer: 'Strength gains are specific to the movement tested. Practice the lift you want to improve. For muscle size, the review found no clear advantage for either equipment type.',
  },
  {
    source: 'press-comparison',
    needs: [/\bpush[ -]?ups?\b/, /\bbench[ -]?press\w*\b/],
    exclude: /\b(?:incline angle|calories|injur\w*|wrist|shoulder pain)\b/,
    answer: 'In 18 young men, push-ups adjusted to match a light bench press produced similar gains in strength and muscle thickness over 8 weeks. One rep is not a fixed weight equivalent.',
  },
  {
    source: 'training-failure',
    needs: [/\b(?:to|until|muscular|repetition|technical) failure\b/, /\b(?:muscle|mass|hypertrophy|strength|sets?|reps?|lifting)\b/],
    answer: 'Training to failure was not required for gains. Across 15 studies in young adults, average strength and muscle growth did not differ significantly. This does not settle every set scheme.',
  },
  {
    source: 'training-load',
    needs: [/\b(?:heavy|heavier|high loads?|low reps?|more weight)\b/, /\b(?:light|lighter|low loads?|high\w* reps?|more reps?|body[ -]?weight)\b/, /\b(?:strength|growth|muscle|mass|hypertrophy|size|stronger)\b/],
    answer: 'In adults training to failure, muscle growth was similar across loads. Moderate and heavy loads improved strength more than light loads. This comparison assumes comparable effort.',
  },
  {
    source: 'vegetable-vitamins',
    needs: [/\b(?:microwav\w*|boil\w*|steam\w*)\b/, /\b(?:nutrients?|vitamins?|nutri(?:tion|tional) value)\b/, /\b(?:vegetables?|food|broccoli|carrots?|spinach|potatoes?|zucchini)\b/],
    exclude: /\b(?:meat|milk|fish|eggs?|chicken|reheat\w*)\b/,
    answer: 'In tested vegetables, vitamin C retention was generally higher with microwaving than boiling. Other vitamins varied by vegetable. No method preserved every nutrient best.',
  },
  {
    source: 'protein-processing',
    needs: [/\b(?:meat|chicken|beef|pork|poultry)\b/, /\b(?:cook\w*|heat\w*|denatur\w*)\b/, /\bproteins?\b/, /\b(?:destroy\w*|denatur\w*|digest\w*|absorb\w*|usable|break down|structure)\b/],
    exclude: /\b(?:grams?|calories|kcal|whey|powder|protein shakes?)\b/,
    answer: 'Heat changes protein structure. Denaturation alone does not erase nutritional value. In meat it can make proteins more accessible to digestive enzymes. Effects vary with processing.',
  },
  {
    source: 'protein-timing',
    needs: [/\bprotein\b/, /\b(?:timing|immediately|post[ -]?workout|before or after|anabolic window)\b/, /\b(?:lift\w*|muscle|weights?|resistance training|hypertrophy)\b/],
    exclude: /\b(?:grams?|dose|recovery|endurance|fasting|sleep|how much)\b/,
    answer: 'A resistance training meta-analysis found no clear independent timing effect on muscle growth after adjustment. Total protein intake was a stronger predictor. It did not establish a required post-workout window.',
  },
  {
    source: 'cooking-yield',
    needs: [/\b(?:meat|chicken|poultry|beef|pork|turkey|steak|lamb)\b/, /\b(?:raw|uncooked|cook\w*|grill\w*)\b/, /\b(?:weigh\w*|calor\w*|kcal|per 100|protein|tracking)\b/],
    exclude: /\b(?:recipe|batch|label|per serving|calculate|how many|how much|\d+\s*(?:g|grams?|oz|lb|kcal)|diet plan|nutrient loss|destroy\w*|denatur\w*)\b/,
    answer: 'Match raw weight to a raw entry or cooked weight to a cooked entry for that method. Water and fat changes alter values per gram. If the state is missing, do not assume one.',
  },
  {
    source: 'serving-basis',
    needs: [/\bserving size\b/, /\b(?:portion|mean|recommend\w*|container|much to eat)\b/],
    exclude: /\b(?:recipe|calculate|per 100|eu|uk|europe\w*|canad\w*|australia\w*|india\w*|\d+\s*g)\b/,
    answer: 'US label serving sizes reflect typical consumption. They do not recommend a portion. Divide your amount by serving size in matching units, then scale each label value by that ratio.',
  },
  {
    source: 'macro-energy',
    needs: [/\b(?:grams?|calories per|kcal per)\b/, /\b(?:proteins?|carbs?|carbohydrates?|fat)\b/, /\b(?:energy|calories|kcal)\b/],
    exclude: /\d|\b(?:recipe|label|daily|intake|target|exercise|diet|burn\w*|weight loss|fiber|fibre)\b/,
    answer: 'Protein and carbohydrate each supply about 4 kcal per gram, fat about 9. For one portion, estimate kcal as 4 × (protein g + carbohydrate g) + 9 × fat g.',
  },
];

const question = /\?|\b(?:compare|comparison|versus|vs|differences?|explain|why|when|how|which|better|equivalent|more effective|pros and cons)\b/;
const otherOutput = /\b(?:write|translate|rewrite|summari[sz]e|edit|critique|proofread|build (?:an? |my )?(?:app|site|website)|design|generate|implement|create|develop|make me|plan my|programming|software|apps?|code|workout (?:plan|routine)|training (?:plan|schedule)|meal plan|recipe|poster|presentation|template|essay|blog|logo|script|slide\w*|quiz|poem|python|javascript|infographic|chart)\b/;
const unsupported = /\b(?:unsafe|safer|safest|safety|food poisoning|bacteria|pathogens?|dangerous|toxins?|spoilage|contraindications?|latest|this (?:week|month|year)|today|recent studies|as of \d|personal experiences?|firsthand|first[ -]hand|what did you|have you|anecdotes?|cite \d|two sources|multiple sources|how much (?:protein|fat)|how many calories should|personalized|specific paper|my manuscript)\b/;

function factualAnswer(contract) {
  const text = contract.task.toLowerCase().replace(/\s+/g, ' ');
  // Background about an author's plans is not itself a writing request.
  const output = text.replace(/\b(?:i am|i['’]m|we are) (?:trying |planning )?to (?:write|publish) (?:a |an )?(?:review |research )?(?:paper|article)\b/g, '');
  if (!question.test(text) || otherOutput.test(output) || unsupported.test(text) ||
      contract.project?.stack?.length || contract.project?.files?.length || contract.tools?.length || contract.forbiddenTools?.length ||
      contract.formats?.some(f => !['plain-text', 'markdown'].includes(f)) || contract.qualityBar?.length ||
      !['unknown','article','plan'].includes(contract.deliverables[0].kind)) return;
  // Require the concepts in the actual question. Later background can
  // disqualify a match or add a conflict, but cannot establish a match.
  const focus = text.split('?', 1)[0];
  const hits = rules.filter(r => r.needs.every(re => re.test(text)) && !r.exclude?.test(text));
  if (hits.length !== 1 || !hits[0].needs.every(re => re.test(focus))) return;
  const { source, answer } = hits[0];
  const limited = contract.constraints?.includes('no-cloud') || contract.budget === 'open-source' ||
    /\b(?:only (?:my |the )?(?:supplied|attached|given|provided|local)|(?:supplied|attached|provided) sources only|no (?:outside|external|web) (?:sources|links|references)|only (?:my |the )?(?:notes|sources|documents|files)|use (?:my|the) (?:notes|documents|files) only)\b/.test(text);
  return {
    topic: source, evidence: true, inline: true, localOnly: true,
    resource: limited ? null : source,
    check: limited ? 'Use only supplied evidence. If it does not answer the question, state what is missing.' : answer,
  };
}
// A factual question without a verified match does not benefit from the
// nearest lexical skill (for instance, "running" an advertising campaign).
function evidenceGap(contract) {
  if (contract.deliverables.length !== 1 || contract.deliverables[0].kind !== 'unknown' ||
      contract.tools.length || contract.project.stack.length || contract.formats.length ||
      contract.qualityBar.length || contract.requestedActions.length || contract.stage) return false;
  const text = contract.task.toLowerCase();
  return question.test(text) && !otherOutput.test(text) &&
    /\b(?:why|what|which|does|are|is|can|versus|vs|compare|difference|how (?:much|many|does))\b/.test(text) &&
    /\b(?:preprints?|citations?|research papers?|google scholar|scopus|nutri(?:tion|ents?)|vitamins?|calories|protein|meat|running outdoors|running (?:make|shoes|pace)|treadmill|running speed|push[ -]?ups?|strength training|muscle growth|lifting weights)\b/.test(text);
}

// A mention of a publication or web page in a research question is
// insufficient evidence that the user wants us to produce one.
const contentKinds = new Set(['article', 'social-copy', 'newsletter', 'static-graphic', 'web-site', 'web-redesign']);
function incidentalOutput(contract) {
  if (!contract.task?.includes('?') || contract.tools.length || contract.formats.length ||
      contract.project.stack.length || contract.stage || contract.requestedActions.length ||
      !contract.deliverables.length || !contract.deliverables.every(d => contentKinds.has(d.kind))) return false;
  const text = contract.task.toLowerCase();
  const focus = text.split('?', 1)[0];
  return /\b(?:journals?|papers?|scholarly|citations?|research\w*|peer[ -]review|academic|studies)\b/.test(focus) &&
    /\b(?:why|should|is|are|does|can|what)\b/.test(focus) &&
    !/\b(?:write|create|draft|prepare|make|generate|build|launch|design|redesign|implement|develop|edit|rewrite|summari[sz]e|review my|improve|update|produce|give me|need|want|turn .+ into)\b/.test(text);
}

module.exports = { factualAnswer, evidenceGap, incidentalOutput };

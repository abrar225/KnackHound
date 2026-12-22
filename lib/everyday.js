'use strict';

const { factualAnswer } = require('./factual');
const { calculate, labelEnergy } = require('./nutrition');

// Match the output before its subject. These are routing hints, never new skills.
// Only fixed topic labels and hostnames can enter a provider query.
// Only these narrow questions may bypass the general software exclusion below.
const technical = [
  {
    match: /\b(?:how (?:do|does|can)|explain|teach|understand|walk me through|show me)\b.{0,100}\b(?:dynamic programming|knapsack|recursion|binary search|sorting algorithms?|graph traversal)\b/i,
    exclude: /\b(?:profile|benchmark|my code|production|latency|bottleneck)\b/i,
    topic: 'algorithm explanation', site: 'ocw.mit.edu', outputKind: 'performance',
    skill: 'janestreet/agent_skills/socratic-tutor',
    check: 'Define the inputs and base case. Trace a small example, explain the recurrence or invariant, then compare time and space costs.',
  },
  {
    match: /\b(?:write|build|design|create|craft|generate|need|make)\b.{0,40}\bprompts?\b.{0,180}\bsql\b/i,
    exclude: /\b(?:command prompt|prompt injection)\b/i,
    topic: 'SQL prompt design', site: 'www.postgresql.org', outputKind: 'sql-optimization',
    skill: 'phuryn/pm-skills/sql-queries', reason: 'Supports query generation only. Check the prompt separately.',
    check: 'Specify dialect, allowed schema and expected output in the prompt. Require questions for missing fields. Validate SQL on sample data.',
  },
  {
    match: /\b(?:prevent|avoid|stop|protect|defend|secure|mitigate|fix|guard|block|sanitize|escape)\b.{0,110}\bsql[ -]injections?\b/i,
    topic: 'SQL injection prevention', site: 'owasp.org', resource: 'owasp-asvs', outputKind: 'web-site',
    check: 'Use parameterized queries or ORM filters. Keep input out of query syntax. Review every raw query and test that input stays data.',
  },
  {
    match: /\b(?:check|review|audit|verify|protect|enforce)\b.{0,90}\b(?:access control|permissions?|authorization|idor)\b/i,
    exclude: /\b(?:file permissions?|chmod|folder|role design|mockup)\b/i,
    topic: 'authorization review', site: 'owasp.org', resource: 'owasp-asvs', outputKind: 'web-site',
    curated: 'security-bug-bounty/security-and-hardening',
    check: 'Map roles to allowed operations and objects. Confirm server-side checks for each operation and verify denied access in unit tests.',
  },
  {
    match: /\b(?:cad|solidworks|autocad|fusion 360|freecad)\b.{0,65}\b(?:macros?|add.ins?|plug.ins?|scripts?)\b|\b(?:macro|add.in|plug.in|script)\b.{0,45}\b(?:cad|solidworks|autocad|fusion 360|freecad)\b/i,
    topic: 'CAD automation', outputKind: 'feature', localOnly: true,
    check: 'Confirm CAD product and version. Verify required events and drawing operations in its API before promising support.',
  },
  {
    match: /\bscalable (?:websites?|web apps?|web applications?|web services?)\b|\b(?:scale|scaling|architecture of)\b.{0,38}\b(?:website|web app|web service)\b/i,
    exclude: /\b(?:font|image|layout|landing page|logo|responsive|svg)\b/i,
    topic: 'web architecture', site: 'learn.microsoft.com', resource: 'system-design-primer', outputKind: 'web-site',
    check: 'Estimate peak traffic and latency targets. Map requests through cache, application and storage. Load-test the bottleneck before scaling.',
  },
  {
    match: /\bcent(?:er|re)(?:ing)?\b.{0,45}\b(?:div|element|container|css)\b/i,
    topic: 'css alignment', site: 'developer.mozilla.org', resource: 'css-centering',
    check: 'Use display: grid and place-items: center on the parent. Check its height and browser support. Use flex alignment for older targets.',
  },
  {
    match: /\b(?:secure|protect|authenticat\w*|authoriz\w*)\b.{0,40}\b(?:rest )?api\b|\bapi\b.{0,30}\b(?:authentication|authorization|unauthorized access)\b/i,
    topic: 'api access control', site: 'owasp.org', resource: 'owasp-asvs',
    skill: 'wshobson/agents/auth-implementation-patterns',
    check: 'Verify identity and check permission for the requested object on every request. Test missing credentials and denied access.',
  },
  {
    match: /\b(?:python|\.py)\b/i, exclude: /\b(?:deploy|container|kubernetes)\b/i,
    topic: 'python profiling', site: 'docs.python.org', skill: 'wshobson/agents/python-performance-optimization',
    check: 'Profile a representative run. Compare process CPU time with elapsed time and check I/O wait before choosing an optimization.',
  },
];

const topics = [
  {
    match: /\b(?:influential|seminal|highly cited|most (?:important|cited)|foundational|landmark|key) (?:research |scientific )?(?:articles?|papers?|studies|works?)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
    check: 'Start with two recent field reviews. Collect recurring references. Compare citation counts within year and field to reduce age bias. Read citing passages for actual influence.',
  },
  {
    match: /\b(?:research idea|research question|my (?:specific )?idea|research topic)\b.{0,80}\b(?:novel|original|new|already|before)\b|\b(?:novelty|prior work)\b.{0,60}\b(?:research|literature|papers?)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
    check: 'Search problem and method separately with synonyms, then together. Trace citations of close matches. Compare assumptions, method and results. No hits cannot prove novelty.',
  },
  {
    match: /\b(?:paper|article|study|reference)\b.{0,40}\b(?:from (?:a |the )?citation|without (?:a |the )?title|by citation)|\b(?:verify|check|resolve|look up|identify|find)\b.{0,32}\b(?:doi|incomplete citation)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
    check: 'Paste the citation into Crossref. Without a title, search author, year, journal, volume and first page. Confirm initials and DOI against the publisher. Flag mismatches.',
  },
  {
    match: /\b(?:(?:papers?|articles?|works?|studies)\b.{0,32}\b(?:cit(?:e|ing)|referenc(?:e|ing)|based on|build on|use)\b.{0,40}\b(?:article|study|paper|work)|cit(?:ing|ed) (?:this|a|the|my|another|a given) (?:article|paper|study)|cited by|citation (?:chaining|tracking|search)|forward citations?|backward citations?|who (?:has )?cited)\b/i,
    exclude: /\b(?:citation style|apa|mla|chicago style|bibtex|how (?:do i|to) cite)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
    chaining: true, check: 'Search the quoted title in Google Scholar. Open “cited by” for later papers or references for earlier work. Check the citing passage, deduplicate by DOI and flag coverage gaps.',
  },
  {
    match: /\b(?:food track(?:er|ing)|tracking (?:my )?(?:food|calories)|logging (?:my )?food|calorie track(?:er|ing)|myfitnesspal)\b/i,
    exclude: /\b(?:build|develop|design|debug|create|implement|software|code)\b/i,
    topic: 'food logging', site: 'fdc.nal.usda.gov', resource: 'fooddata-central',
    check: 'Check entries against the package label. Weigh edible portions, match raw or cooked state and include oils and drinks. Count a recipe once, then log only your share.',
  },
  {
    match: /\b(?:serving sizes?|servings? per container|nutrition labels?|food labels?|as consumed|as prepared)\b/i,
    exclude: /\b(?:design|template|legal|regulation|print|compliance|logo|branding|mockup|artwork|make|create|draw|write)\b/i,
    topic: 'food labels', outputKind: 'static-graphic', site: 'fdc.nal.usda.gov', resource: 'fooddata-central',
    check: 'Serving size is a reference amount. It does not recommend a portion. Divide the amount eaten by serving size in matching units, then multiply each label value by that ratio.',
  },
  {
    match: /\b(?:fat|carbs?|carbohydrates?|proteins?|macros?|macronutrients?)\b/i,
    requires: /\b(?:calories|kcal|energy)\b/i,
    exclude: /\b(?:recipe|per \d+|per serving|nutrition facts|lose weight|daily|burn\w*|deficit|surplus|weight loss|workout|research|studies|exercise)\b/i,
    topic: 'macro energy', site: 'www.nal.usda.gov', resource: 'macro-energy',
    check: 'For the same portion, get grams of protein, carbs and fat. Estimate kcal as 4 × (protein + carbs) + 9 × fat. Check against the label.',
  },
  {
    match: /\b(?:nutrition(?:al)? (?:values?|information|content|facts?)|nutrient totals?|macros?|calorie (?:count|content)|calories|kcal|(?:protein|fat|carbs|fiber|fibre) per (?:serving|\d+)|nutrition per serving)\b/i,
    requires: /\b(?:recipes?|ingredients?|batch|servings?|portions?|cooking|homemade|home.made|per \d+|\/\d+|per gram|cooked weight|calculate|how many)\b/i,
    exclude: /\b(?:burn\w*|maintenance|daily (?:need|intake)|deficit|surplus|should i|weight loss|exercise|workout|bmr|tdee|research|studies)\b/i,
    topic: 'recipe nutrition', site: 'fdc.nal.usda.gov', resource: 'fooddata-central',
    check: 'Sum edible grams × nutrient per 100 g ÷ 100 for each ingredient. Match raw or cooked state. Divide by servings or multiply by portion weight ÷ finished weight. Ask for missing amounts.',
  },
  {
    match: /\b(?:race|5k|running|jogging|run)\b/i,
    requires: /\b(?:race training|training plan|race plan|run a 5k|run 5k|running for fitness)\b/i,
    exclude: /\b(?:script|computer|code|server|app|business|software|research|studies|article|blog|shoes)\b/i,
    topic: 'running schedule', site: 'www.nhs.uk', resource: 'nhs-run-walk',
    check: 'A race plan is optional for general fitness. Keep familiar runs easy, take a rest day between runs and build up gradually if comfortable.',
  },
  {
    match: /\b(?:beginners?|start(?:ing)?|begin|new to|getting into|take up|first|couch to|build up)\b.{0,55}\b(?:running|jogging|5k|5 km)\b|\b(?:running|jogging)\b.{0,42}\b(?:beginners?|5k|endurance)\b/i,
    exclude: /\b(?:code|server|linux|programming|script|computer|windows|terminal|command|process|python|program running|research|studies|study|article|blog|shoes)\b/i,
    topic: 'beginner running', site: 'www.nhs.uk', resource: 'nhs-run-walk',
    check: 'Start and finish with a walk. Alternate easy 1-minute runs and 90-second walks as tolerated. Rest a day between sessions. Repeat before increasing.',
  },
  {
    match: /\b(?:(?:build|gain|increase|improve)\b.{0,24}\b(?:cardio|aerobic fitness|running endurance)|endurance (?:for|when) running|(?:cardio|aerobic) (?:exercises?|training|workouts?))\b/i,
    exclude: /\b(?:health condition|research|studies|evidence|medical|article|blog|marketing)\b/i,
    topic: 'aerobic training', site: 'odphp.health.gov', resource: 'activity-planner',
    check: 'Start with comfortable walks. Add brisk intervals at a pace that allows conversation. Recover at an easy pace. Increase duration gradually.',
  },
  {
    match: /\b(?:protein (?:intake|sources?|content|foods?)|sources? of (?:protein|iron|fib(?:er|re)|calcium)|nutri(?:tion(?:al)?|ent) (?:values?|info(?:rmation)?|content|profile|data)|nutrition facts|(?:foods?|eat|vegan|vegetarian)\b.{0,65}\b(?:protein|nutrients?)|how much (?:protein|fib(?:er|re)|iron|calcium))\b/i,
    exclude: /\b(?:sequencing|folding|expression|synthesis|protein structure|meal plan|recipe|biochemistry|research|studies)\b/i,
    topic: 'food composition', site: 'fdc.nal.usda.gov', resource: 'fooddata-central',
    check: 'Compare foods in the same cooked or raw state per 100 g and per serving. Cite the data entries. Avoid prescribing intake targets.',
  },
  {
    match: /\b(?:walking|walks?|yoga|stretches|stretching|physical activity|cycling|jogging)\b/i,
    exclude: /\b(?:landing page|branding|studio|advertising|marketing|logo|copywriting|posters?|walk me|walk through|walking through|walk into|story|dog|tour|software|stretching (?:a|the) image|animation|research|studies|evidence|routine|workout|schedule|exercise plan)\b/i,
    topic: 'activity guidance', site: 'medlineplus.gov', resource: 'fitness-basics',
    check: 'Match activity to current ability. Explain supported benefits, include a lower-intensity option and flag limitations. Avoid universal safety claims.',
  },
  {
    match: /\b(?:read(?:ing)?|understand(?:ing)?|comprehend(?:ing)?|interpret(?:ing)?|make sense of)\b.{0,60}\b(?:papers?|journal articles?|research articles?|scientific articles?|academic articles?)\b/i,
    exclude: /\b(?:search|find|locate|critique|summari[sz]e|assess|review|proofread|rewrite|compare)\b/i,
    topic: 'reading research papers', site: 'owl.purdue.edu', skill: 'xuzhen-li/literature-review-skills/paper-deep-reading',
    check: 'Start with the question and abstract. Define unfamiliar terms, then map each claim to a figure or passage. Note limits and unresolved questions.',
  },
  {
    match: /\b(?:design|create|make|draft|develop)\b.{0,32}\b(?:logo|brand identity|visual identity|color palette)\b/i,
    exclude: /\b(?:animation|animate|svg|code|logo reveal)\b/i,
    topic: 'brand identity', site: 'www.designcouncil.org.uk', skill: 'cofoundy/brand-skills/brand-identity',
    check: 'Define the audience and brand traits. Compare two directions and check legibility at small sizes, in grayscale and on light and dark backgrounds.',
  },
  {
    match: /\b(?:writ(?:e|ing)|draft|author|compose|submit|publish|edit|prepare|proofread|format|structure|revise|create)\b.{0,65}\b(?:scientific|academic|journal|research) (?:paper|manuscript|article)\b/i,
    exclude: /\b(?:summari[sz]e|appraise|critique|assess|evaluate|find|locate|review)\b/i,
    topic: 'academic writing', site: 'owl.purdue.edu', resource: 'evaluate-sources', skill: 'k-dense-ai/scientific-agent-skills/scientific-writing',
    check: 'Check the journal format, connect claims to verified references and separate results from interpretation. For edits, preserve meaning and voice.',
  },
  {
    match: /\b(?:docx|(?:microsoft |ms )?word (?:documents?|files?))\b/i,
    exclude: /\b(?:google docs|libreoffice|word count|word limit)\b/i,
    topic: 'word document', site: 'support.microsoft.com', resource: 'word-help',
    skill: 'anthropics/skills/docx', outputKind: 'sop-doc',
    check: 'Open the editable document and verify heading structure, page breaks and required sections.',
  },
  {
    match: /\b(?:design|creative) brief\b/i, exclude: /\b(?:using|from|follow|based on) (?:the |my |a )?(?:design|creative) brief\b/i,
    topic: 'design brief', site: 'www.designcouncil.org.uk', outputKind: 'static-graphic',
    skill: 'owl-listener/designer-skills/design-brief',
    check: 'Write the brief with the audience, purpose, constraints, required files and approval criteria.',
  },
  {
    match: /\b(?:paid ads?|paid advertising|paid ad campaign|ppc campaign)\b/i,
    exclude: /\b(?:no (?:budget|ad spend)|free|organic|zero budget)\b/i,
    topic: 'paid advertising', site: 'support.google.com', skill: 'kostja94/marketing-skills/paid-ads-strategy',
    check: 'Confirm the audience, budget cap and conversion goal before comparing paid channels.',
  },
  {
    match: /\bcover letter\b/i, topic: 'cover letter', site: 'careeronestop.org',
    skill: 'paramchoudhary/resumeskills/cover-letter-generator',
    check: 'Tie each claim to the resume and the job description.',
  },
  {
    match: /\b(?:job interview|interview (?:practice|prep\w*)|mock interview|prep(?:are)? (?:a )?(?:sheet |questions )?for .{0,36}interview)\b/i,
    topic: 'job interview practice', outputKind: 'video-export', exclude: /\b(?:footage|film|recording|transcript|video|subtitles)\b/i, site: 'careeronestop.org',
    skill: 'paramchoudhary/resumeskills/interview-prep-generator',
    check: 'Use role-specific questions and examples the applicant can substantiate.',
  },
  {
    match: /\b(?:draft|write|compose|rewrite|reply|send|edit|polish|rephrase|respond to)\b.{0,45}\b(?:e-?mail|reply|apology|thank.you note|thank.you message)\b/i,
    exclude: /\b(?:cold|marketing|sales|outreach|sequence|campaign|newsletter|template engine)\b/i,
    topic: 'professional email', site: 'owl.purdue.edu', resource: 'purdue-email',
    skill: 'refoundai/lenny-skills/written-communication',
    reason: 'Use the writing structure only if it suits the recipient and tone.',
    check: 'Lead with the request. Match the recipient and tone, preserve facts and dates, and close with a next step.',
  },
  {
    match: /\b(?:speaker|author|professional|conference|short|personal|write a|draft a) bio(?:graphy)?\b/i,
    topic: 'speaker biography', site: 'owl.purdue.edu',
    skill: 'timonwa/writing-skills/editing-standards',
    reason: 'Optional editing pass after drafting from supplied facts.',
    check: 'Open with the current role, connect one verified achievement to the audience and stay within the word limit. Ask for missing facts.',
  },
  {
    match: /\bgrant (?:proposal|application)\b/i, exclude: /\b(?:research|scientific|NIH|NSF)\b/i,
    topic: 'grant writing', site: 'owl.purdue.edu', resource: 'grant-writing',
    curated: 'research-science/deep-research', online: true,
    reason: 'Only for supporting evidence and funder research. Confirm access to search tools.',
    check: 'Map the need, proposed activities, measurable outcomes and itemized costs to the funder’s criteria. Flag missing evidence.',
  },
  {
    match: /\b(?:proofread|copy.edit|(?:edit|rewrite|rephrase|polish) (?:my|this|the) (?:text|paragraph|draft|copy|sentence|passage|essay))\b/i,
    related: /^(?:editing-standards|copy-editing|written-communication)$/,
    topic: 'copy editing', site: 'owl.purdue.edu', skill: 'coreyhaines31/marketingskills/copy-editing',
    check: 'Preserve the author’s meaning and flag unsupported factual changes.',
  },
  {
    match: /\b(?:lesson plans?|workshop for teaching|classroom activit\w+|teaching plan|plan a lesson)\b/i,
    topic: 'lesson planning', site: 'openstax.org', skill: 'suzheng/k2f/k2f-lesson-plan',
    check: 'Match activities and an assessment to the learning goal, grade level and time available.',
  },
  {
    match: /\b(?:evaluat\w*|check|verify|judge|assess)\b.{0,45}\b(?:credibility|sources?|references?)\b|\b(?:credible|trustworthy|reliable) sources?\b/i,
    exclude: /\b(?:studies|peer.reviewed|papers?|scholarly)\b/i,
    topic: 'source evaluation', site: 'owl.purdue.edu', resource: 'evaluate-sources',
    check: 'Check authorship, date, methods and conflicts. Trace the claim to its original evidence and corroborate it independently.',
  },
  {
    match: /\b(?:(?:recover\w*|rest days?)\b.{0,70}\b(?:gym|lifting|workouts?|exercises?|strength training)|(?:gym|lifting|workouts?|exercises?)\b.{0,50}\b(?:rest days?|recovery)|physical fitness|physical activity|benefits of (?:regular )?exercise|start (?:exercising|working out)|get (?:fit|in shape))\b/i,
    exclude: /\b(?:routine|plan|schedule|workout plan|scientific|research|studies|evidence)\b/i,
    topic: 'physical fitness basics', site: 'medlineplus.gov', resource: 'fitness-basics',
    check: 'Check current ability and limitations. Choose an accessible activity, start gently and include recovery. Flag questions requiring medical advice.',
  },
  {
    match: /\b(?:study guide|spaced repetition cards|flashcards)\b/i,
    exclude: /\b(?:quiz me|teach me|tutor me|law school|bar exam)\b/i,
    topic: 'study materials', site: 'www.learningscientists.org', resource: 'study-strategies', outputKind: 'sop-doc',
    skill: 'janestreet/agent_skills/socratic-tutor',
    reason: 'Use the retrieval practice method for the study questions.',
    check: 'Group the supplied material by concept. Write one recall prompt and a checked answer per concept. Schedule missed items for review.',
  },
  {
    match: /\b(?:teach me|quiz me|tutor me|help me (?:learn|study|understand)|(?:how (?:to|can i|do i)|want to|where (?:can|should) i|best way to|tips (?:to|for)) (?:learn|study|start learning)|study for .{0,30}exam|study (?:guide|plan|schedule)|practice questions|exam prep\w*|flashcards?|prepare for (?:an? |my )?[^.]{0,32}exam)\b/i,
    topic: 'study strategies', site: 'www.learningscientists.org', resource: 'study-strategies',
    skill: 'janestreet/agent_skills/socratic-tutor',
    check: 'Use the requested topic and level. Give a worked example, then ask a practice question. Check the answer against a reliable source and explain errors.',
  },
  {
    match: /\b(?:investor|startup|fundraising) pitch deck\b/i,
    topic: 'investor pitch deck', site: 'www.sba.gov', skill: 'emotixco/claude-skills-founder/pitch-deck',
    check: 'Check the evidence behind the market, traction and funding request.',
  },
  {
    match: /\b(?:spreadsheet|excel|xlsx|workbook)\b/i, exclude: /\b(?:google sheets?|libreoffice|numbers|teach|learn)\b/i,
    topic: 'excel spreadsheet', site: 'support.microsoft.com', resource: 'excel-help',
    skill: 'anthropics/skills/xlsx', check: 'Check formulas, totals and empty cells against sample input.',
  },
  {
    match: /\b(?:presentations?|slide deck|powerpoint|pptx|slides)\b/i, exclude: /\b(?:google slides|keynote|canva|html|reveal.js)\b/i,
    topic: 'powerpoint slides', site: 'support.microsoft.com', resource: 'powerpoint-help',
    skill: 'anthropics/skills/pptx', check: 'Give each slide a clear point and check legibility at presentation size.',
  },
  {
    match: /\b(?:go.to.market|product launch|launch campaign)\b/i,
    topic: 'product launch', site: 'www.sba.gov', skill: 'magnus919/agent-skills/go-to-market',
    check: 'Connect the audience, offer, launch channel and success metric.',
  },
  {
    match: /\b(?:business plan|business model)\b/i,
    topic: 'business planning', site: 'www.sba.gov', resource: 'sba-planning',
    skill: 'sandbaseai/sandbase-skills/business-model',
    check: 'Separate documented demand and costs from assumptions that still need testing.',
  },
  {
    match: /\b(?:video (?:script|outline)|voiceover script|(?:script|outline) for (?:a |an |my )?(?:youtube |short )?video)\b/i,
    topic: 'video script', site: 'support.google.com', outputKind: 'video-export', skill: 'supercmohq/supercmo-skills/writing-video-scripts',
    check: 'Read the script aloud and check runtime, audience and the closing action.',
  },
  {
    match: /\b(?:summari[sz]e|recap|minutes|action items)\b.{0,45}\bmeeting\b|\bmeeting (?:notes|minutes|summary|recap)\b/i,
    exclude: /\b(?:extract|from|using|based on)\b.{0,24}\bmeeting (?:notes|minutes)\b/i,
    topic: 'meeting summary', site: 'support.microsoft.com', skill: 'phuryn/pm-skills/summarize-meeting',
    check: 'Separate decisions from proposals. Use only owners and dates in the notes.',
  },
  {
    match: /\b(?:literature|systematic|scoping) review\b/i,
    exclude: /\b(?:proofread|edit|format|summari[sz]e) (?:my |this |the )?(?:literature|systematic|scoping) review\b/i,
    topic: 'literature review', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-thinking-literature-review',
    check: 'Define inclusion criteria, log searches and exclusions, then compare findings and limitations. Cite only verified sources.',
  },
  {
    match: /\b(?:bibliograph(?:y|ies)|scientific evidence|scientific studies|peer.reviewed (?:studies|sources|articles)|scholarly sources|academic references)\b|\b(?:find|locate|look up|search for|identify|gather|list|collect|suggest|provide|recommend)\b.{0,75}\b(?:peer.reviewed|academic|scholarly|scientific|research (?:articles?|papers?)|(?:related|relevant|similar|published|important|interesting|recent|new) (?:articles?|papers?)|studies|citations?)\b/i,
    exclude: /\b(?:summari[sz]e|critique|edit|proofread|evaluate|assess|synthesi[sz]e)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
  },
  {
    match: /\b(?:critique|assess|evaluate|appraise|critically review)\b.{0,85}\b(?:paper|study|journal article|manuscript)\b/i,
    topic: 'scholarly evaluation', site: 'search.crossref.org',
    curated: 'research-science/scientific-thinking-scholar-evaluation',
    check: 'Check the methods, sample, possible biases and whether the data support each claim. Request the paper if absent.',
  },
  {
    match: /\b(?:summari[sz]e|synthesi[sz]e|compare|review|findings)\b.{0,65}\b(?:papers?|studies|research articles?)\b/i,
    exclude: /\b(?:systematic|scoping|literature|peer) review|meta.analysis|risk of bias|screening criteria|search strategy\b/i,
    related: /^(?:paper-deep-reading|research-summarizer)$/,
    topic: 'research synthesis', site: 'pubmed.ncbi.nlm.nih.gov', skill: 'alirezarezvani/claude-skills/research-summarizer',
    check: 'Trace claims to the supplied papers and keep limitations alongside findings.',
  },
  {
    match: /\b(?:research (?:on|about|into)|(?:any|which|what|relevant|published|existing|previous) (?:research|studies|papers?)|(?:papers?|studies) (?:about|on|showing|that|linking)|literature search(?:es)?|(?:recent|new|related|relevant) papers (?:in|on|about)|(?:find|search for) (?:a |the )?(?:papers?|journal articles?)\b.{0,32}\b(?:field|topic|subject|published)|search (?:for |the )?(?:related |relevant )?(?:literature|articles|papers)|(?:what|which) evidence|according to (?:what )?(?:research|studies)|cite (?:your |the )?sources|include (?:statistics|references|citations|links to .{0,30}papers)|evidence (?:on|for|supports)|with (?:sources|references|citations))\b/i,
    exclude: /\b(?:systematic review|literature review|research proposal|rewrite|edit|proofread|market research|keyword research|research paper)\b/i,
    topic: 'academic literature search', site: 'search.crossref.org', resource: 'crossref-search',
    curated: 'research-science/scientific-db-openalex-database', online: true,
  },
  {
    match: /\b(?:ip clauses?|intellectual property clauses?)\b/i,
    topic: 'intellectual property terms', site: 'www.uspto.gov', skill: 'anthropics/claude-for-legal/ip-clause-review',
    check: 'List clauses and questions for a qualified reviewer. Flag unknown jurisdiction and scope.',
  },
  {
    match: /\b(?:write|compose|draft|rewrite)\b.{0,30}\b(?:polite|formal|business|professional) letter\b/i,
    exclude: /\b(?:legal|cover|medical|recommendation|resignation|cease and desist|demand) letter\b/i,
    topic: 'business letter', site: 'owl.purdue.edu', resource: 'business-letter',
    check: 'Identify the recipient, explain the request and close with a clear next step.',
  },
  {
    match: /\b(?:weekly (?:schedule|calendar|time blocks?)|plan (?:my |our )?week|time.block (?:my |the )?week)\b/i,
    exclude: /\b(?:workout|meals?|fitness|sprint|social media|publishing|content|campaign)\b/i,
    topic: 'weekly planning', site: 'ctl.stanford.edu', resource: 'weekly-planner',
    check: 'Place fixed commitments first. Block time for priorities and leave space for changes.',
  },
  {
    match: /\b(?:stay fit|calisthenics?|calisthenic workouts?|bodyweight[ -](?:only|training|routine|program)|(?:exercise|training) schedule|(?:get|become) stronger (?:at home|without (?:a gym|equipment|weights))|home exercises?|exercise at home|work(?:ing)? out at home|push[ -]?ups?|pull[ -]?ups?|squats?|(?:morning|daily|home|beginner) exercises?|exercises?\b.{0,50}\b(?:in shape|every morning|each day)|(?:exercise|workout|fitness|physical activity|gym|running|strength training) (?:plans?|schedule|routine|program)|strength (?:training )?exercises|exercises?\b.{0,55}\b(?:core|abs|abdominal|strength|muscles?|gym|back|legs|arms|bodyweight|fitness|at home)|(?:strength|cardio|stretching|bodyweight|abdominal) exercises?|(?:weekly|home|bodyweight|beginner|daily) workouts?|(?:plan|create|build|design|suggest|make|develop|recommend|want|need)\b.{0,36}\bworkouts?)\b/i,
    exclude: /\b(?:programming|code|poem|story|brand|commercial|landing page|marketing|business plan|research|studies)\b/i,
    topic: 'physical activity planner', site: 'odphp.health.gov', resource: 'activity-planner',
    check: 'Schedule activities and recovery around ability, available time and equipment. Confirm limitations before increasing difficulty.',
  },
  {
    match: /\b(?:diet (?:charts?|plans?)|meal (?:planning|prep|plans?|planner|ideas)|school lunches|grocery list|weekly menu|plan\b.{0,26}\b(?:menu|dinner|lunch|breakfast)|(?:lunch|dinner|breakfast) plan|(?:plan|prepare|suggest|weekly|cheap|budget)\b.{0,42}\b(?:meals|lunches|dinners|breakfasts))\b/i,
    topic: 'weekly meal planning', site: 'www.canada.ca', resource: 'meal-planning',
    check: 'Group meals by day and servings. Check exclusions and prep time. Combine quantities into one shopping list and check total cost.',
  },
  {
    match: /\b(?:recipes?|healthy snacks?|(?:suggest|recommend) (?:me )?(?:a )?dish|steps to cook|how (?:can i|do i|to) (?:cook|bake)|(?:simple|easy|quick|healthy|family|suggest|recommend|ideas for)\b.{0,38}\b(?:dinners?|lunch(?:es)?|breakfasts?|meals?)|(?:what|things|ideas|something)\b.{0,35}\b(?:cook|cooking|eat|make for dinner)|cook (?:with|using))\b/i,
    exclude: /\b(?:meal prep|meal plan|menu design|restaurant|software|school lunches|grocery list|weekly|for a week|week of|recipe for (?:success|disaster|failure)|mosquito|trap|cleaning|chemical|dangerous|fictional|game|soap|potion|glue|paint|crafting|poison)\b/i,
    topic: 'recipe ideas', site: 'www.canada.ca', resource: 'food-guide-recipes',
    check: 'Start with the available ingredients. List missing items, quantities, prep time and steps. Check every substitution against exclusions.',
  },
];

function homeSession(brief) {
  const numbers = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, fifteen:15, twenty:20, thirty:30 };
  const timed = brief.replace(/\b([a-z]+)(?=[ -](?:minutes?|mins?)\b)/gi, word => Object.hasOwn(numbers, word.toLowerCase()) ? numbers[word.toLowerCase()] : word);
  if (/\b[a-z]+[ -](?:minutes?|mins?)\b|\b\d+\.\d+[ -]?(?:minutes?|mins?)\b/i.test(timed)) return;
  const times = [...new Set([...timed.matchAll(/\b(\d+)[ -]?(?:minutes?|mins?)\b/gi)].map(m => Number(m[1])))];
  const days = brief.match(/\b(one|two|three|four|five|six|seven|\d+)[ -]days?\b/i)?.[1];
  if (times.length > 1 || times.some(t => t < 5 || t > 60) ||
      /\b(?:seconds?|hours?|under \d+|less than|only (?:one|two|three|four)|\d+[-–]\d+|seated|wheelchair|no standing|cannot stand|no walls?|without walls?)\b/i.test(brief)) return;
  const minutes = times[0] || 10;
  const warmup = Math.min(5, Math.floor(minutes / 4));
  const schedule = days || /\b(?:daily|every day|weekly|times a week)\b/i.test(brief) ? 'Use the requested days. Alternate strength with easy walking or rest.' :
    'Start twice a week with rest between strength days.';
  return minutes + ' min. March gently ' + warmup + ' min. For ' + (minutes - warmup * 2) +
    ' min alternate 5 shallow squats, 5 wall presses and easy marching. Rest as needed. Finish with ' +
    warmup + ' min of slow steps and gentle shoulder turns. ' + schedule + ' Add reps gradually. Stop for pain.';
}

const personal = new Set(['activity-planner', 'meal-planning', 'food-guide-recipes', 'fitness-basics', 'fooddata-central', 'macro-energy', 'nhs-run-walk']);
const sensitive = /\b(?:diabet\w*|surgery|medical|diagnos\w*|injur\w*|pain\w*|hurts?|scoliosis|spinal (?:condition|disorder)|arthritis|asthma|breathless\w*|(?:short(?:ness)?|out) of breath|difficulty breathing|chest tightness|fainting|dizziness|pregnan\w*|eating disorder|heart condition|kidney disease|prescription|medication|allerg\w*)\b/i;

function youngUser(text) {
  return /\b(?:(?:[1-9]|1[0-7])[ -]?(?:years?[ -]old|yo)|child(?:ren)?|kids?|graders?|teen(?:ager)?s?|adolescents?|minor|under 18)\b/i.test(text) ||
    /\b(?:i am|i['’]m|aged?|my age is)[: ]+(?:[1-9]|1[0-7]|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen)\b(?![ -](?:minutes?|mins?|days?|weeks?|months?|km|miles?))/i.test(text);
}

// Mentions of packaging and sites can describe the data source.
function foodQuestion(task) {
  return /\b(?:calories?|caloric|kcal|nutrition(?:al)? (?:facts|values?|information)|macronutrients?)\b/i.test(task) &&
    /\?|\b(?:why|does|what|count(?:ing)?|how|calculate|estimate|explain|track)\b/i.test(task) &&
    !/\b(?:build|create|design|develop|implement|redesign|draw|illustrate|edit|publish|launch|write|brand|artwork|logo|mockup|poster|print|template|ux|ui|figma|article|blog|code|app|review|research|studies)\b/i.test(task.replace(/\bbuild (?:muscle|strength)\b/gi, ''));
}

function personalPlan(topic, contract) {
  const brief = [contract.task, contract.deliverables[0].text, ...contract.qualityBar].join(' ');
  // General prevention wording is not a report of an injury. Other risk terms still apply.
  const context = brief.replace(/\b(?:(?:prevent|avoid|reduce the risk of) (?:sports? )?injuries|injury prevention)\b/gi, '');
  if (sensitive.test(context)) return { ...topic, sensitive: true, resource: null,
    check: /\b(?:breathless\w*|(?:short(?:ness)?|out) of breath|difficulty breathing|chest tightness|fainting)\b/i.test(context)
      ? 'Pause exercise. Seek urgent medical advice for breathing difficulty and emergency help for severe symptoms. Get clinician clearance before planning.'
      : 'Ask for the clinician’s or dietitian’s approved limits. Only organize those instructions. Do not prescribe treatment or targets.' };
  const exercise = ['activity-planner', 'fitness-basics', 'nhs-run-walk'].includes(topic.resource);
  if (youngUser(brief) && (exercise || /\b(?:diet|target|lose weight|gain weight|intake)\b/i.test(brief))) {
    return { ...topic, localOnly: true, resource: null, sensitive: true,
      check: 'Use age-appropriate guidance. Confirm ability, supervision and restrictions with a parent or qualified professional before setting personal targets.' };
  }
  const pattern = exercise
    ? /\b(?:no equipment|without (?:any )?equipment|bodyweight|at home|beginners?|low[ -]impact|every morning|no jumping|no weights|without weights|dumbbells?|resistance bands?|(?:one|two|three|four|five|six|seven|\d{1,3})[ -](?:days?|minutes?|weeks?))\b/gi
    : /\b(?:vegetarian|vegan|plant-based|keto|halal|kosher|high[ -]protein|low[ -]carb|(?:nut|gluten|dairy|peanut|egg)[ -]free|(?:without|no|avoid|exclude|not include) (?:peanuts?|nuts?|dairy|eggs?|meat|gluten|cheese|milk|butter|fish|soy|pork)|(?:under |within )?\$\d+(?:\.\d\d)?|\d+[ -]minutes?|on a budget|(?:two|three|four|five|six|seven|\d{1,2}) (?:days|children|people|adults|servings)|family of (?:two|three|four|five|six|\d{1,2}))\b/gi;
  const matches = brief.toLowerCase().match(pattern) || [];
  const terms = [...new Set(matches.map(term => term.replace(/^not include /, 'no ')))];
  if (exercise && /\b(?:no equipment|bodyweight.only|without (?:any )?(?:gym )?equipment)\b/i.test(brief)) {
    for (const item of ['dumbbell', 'dumbbells', 'resistance band', 'resistance bands']) {
      if (terms.includes(item)) terms.splice(terms.indexOf(item), 1);
    }
  }
  const constraints = terms.length ? 'Respect ' + terms.slice(0, 6).join(', ') + '. ' : '';
  let action = topic.check;
  if (topic.resource === 'fooddata-central' || topic.resource === 'macro-energy') {
    const computed = calculate(contract.task) || labelEnergy(contract.task);
    if (computed) return { ...topic, check: computed, inline: true };
    if (topic.topic === 'food composition' && /\b(?:edible|inedible|peel|bone|shell|skin|packaging)\b/i.test(brief)) {
      action = 'Check the entry’s edible portion and refuse notes. Weigh only what you eat. Confirm the package basis separately before applying values per 100 g.';
    } else if (/\b(?:each day|daily|every day|everyday|per day)\b/i.test(brief) && /\b(?:ate|eat|take|consume|track|count)\b/i.test(brief)) {
      action = 'Log each food, drink and oil for the day. Multiply label kcal by servings eaten or use edible grams × kcal per 100 g ÷ 100. Sum the entries.';
    } else if (/\bas (?:consumed|prepared)\b/i.test(brief)) {
      action = 'Use the prepared weight for “as consumed” when cooked as directed. Check whether added ingredients are included. If unclear, confirm with the manufacturer before using dry weight.';
    } else if (topic.topic === 'recipe nutrition' && /\b(?:cook(?:ed|ing)?|raw|baked|fried)\b/i.test(brief)) {
      action = 'Sum edible grams × value per 100 g ÷ 100. Include retained oil and subtract discarded fat. Water changes weight, not batch energy. Multiply by serving weight ÷ finished weight.';
    } else if (topic.topic === 'food composition' && /\b(?:site|database|source|lookup|look up)\b/i.test(brief)) {
      action = 'Search USDA FoodData Central by food and preparation. Check edible portion, units and raw or cooked state before scaling from 100 g.';
    }
  }
  if (topic.resource === 'meal-planning' && /\b(?:diet chart|diet plan)\b/i.test(brief)) {
    action = /\bvegetarian\b/i.test(brief) && !/\b(?:allerg\w*|no|without|avoid|free|exclude|vegan)\b/i.test(brief)
      ? 'Example day. Oats and fruit for breakfast, a packed chickpea and rice lunch, then lentils, vegetables and flatbread. Confirm restrictions and portions. Refer individual weight targets to a dietitian.'
      : 'Plan breakfast, a packed lunch and dinner around the workday. Ask about exclusions and portions before setting quantities. Avoid personal weight targets.';
  }
  let completeSession = false;
  if (topic.topic === 'physical activity planner' && /\b(?:home|bodyweight|no equipment|without (?:any )?(?:equipment|weights|a gym))\b/i.test(brief)) {
    action = 'Start with easy marching, then try shallow squats and wall presses at a comfortable pace. Walk for endurance. Rest between strength days and stop for pain.';
  }
  if (topic.topic === 'beginner running' && /\b(?:\d+ (?:minutes?|seconds?)|no running|walking only)\b/i.test(brief)) {
    action = 'Keep within the stated time. Warm up and cool down walking. Add short easy jogs only if allowed and comfortable. Rest between sessions.';
  }
  if (topic.resource === 'activity-planner' && /\b(?:strength|stronger|abdominal|core|muscles?|abs|push[ -]?ups?|pull[ -]?ups?|squats?)\b/i.test(brief)) {
    topic = { ...topic, resource: 'nhs-strength', site: 'www.nhs.uk' };
    action = /\b(?:push[ -]?ups?|pull[ -]?ups?|squats?|core|abs|arms|legs|abdominal)\b/i.test(brief)
      ? 'Check technique and comfortable range for the target muscles. Start with an easier variation. Stop for pain.'
      : 'Try 5 slow wall presses and 5 sit-to-stands from a stable chair if available. Check technique and comfort. Walk for endurance. Rest between strength days.';
  }
  if (topic.topic === 'physical activity planner' &&
      /\b(?:workouts?|calisthenics?|exercise routine|exercise schedule|bodyweight training|home exercises?|strength training|exercise plan|exercises? at home)\b/i.test(brief) &&
      !/\b(?:compare|technique|equipment only|warm[ -]?up|stretch(?:ing)? only|core only|arms only|gym routine|recovery|rest days?)\b/i.test(brief) &&
      (!/\b(?:barbells?|dumbbells?|kettlebells?|resistance bands?|pull[ -]?ups?)\b/i.test(brief) ||
        /\b(?:bodyweight.only|no equipment|minimal(?:ist)?|without (?:any )?(?:gym )?equipment)\b/i.test(brief))) {
    const session = homeSession(brief);
    if (session) {
      action = session;
      completeSession = true;
    }
  }
  if (exercise && /\b(?:seated|wheelchair|bedbound|no walls?|without walls?)\b/i.test(brief)) {
    return { ...topic, localOnly:true, check:'Confirm available support and comfortable positions. Exclude movements that need unavailable support.' };
  }
  if (exercise && /\b(?:no|without|avoid|cannot|can't|don't|do not|skip|exclude) (?:any )?(?:squats?|standing|walking|running|push[ -]?ups?|wall presses|marching|chairs?|knee bending|walk|run|stand|squat)\b/i.test(brief)) {
    return { ...topic, localOnly: true, check: 'Exclude the named movements. Ask which alternatives are comfortable. Start gently, pause for pain and rest between sessions.' };
  } else if (exercise && /\b(?:recover\w*|rest days?)\b/i.test(brief) && topic.topic !== 'running schedule') {
    action = 'Check session intensity, rest days and recovery before scheduling the next hard session. Ask about limitations.';
  } else if (!exercise && /\b(?:budget|cheap|cost|afford\w*|inexpensive)\b|\$\d/i.test(brief) && topic.resource === 'food-guide-recipes') {
    action = 'Compare ingredient cost per serving. Give quantities, substitutions, time and steps. Check all exclusions.';
  }
  if (exercise && /\b(?:stretches|stretching)\b/i.test(brief) && !/\b(?:avoid|without|no) stretch/i.test(brief)) {
    action += ' Afterward try a gentle calf stretch on each side. No stretch guarantees injury prevention.';
  }
  if (topic.resource === 'food-guide-recipes') {
    if (/\bgrams?\b/i.test(brief)) action += ' Give weights in grams.';
    const missing = brief.match(/\b(?:no|without|do not have|don.t have) (?:a |any )?(butter|blender|oven|eggs?)\b/i);
    if (missing) {
      action += ' Provide a substitute for the missing ' + missing[1] + '.';
    }
  }
  if (terms.length > 6) action += ' Check remaining constraints in the brief.';
  const inline = completeSession || ['food labels', 'food logging', 'macro energy', 'recipe nutrition',
    'beginner running', 'running schedule', 'aerobic training'].includes(topic.topic);
  return { ...topic, check: constraints + action, inline };
}

function everydayTopic(contract, { explicitOutput = false } = {}) {
  if (contract.clarification || contract.requestedActions?.length || contract.deliverables.length !== 1) return;
  const task = contract.task || '';
  const requested = contract.deliverables[0].text;
  const context = [task, requested, ...(contract.qualityBar || [])].join(' ');
  if (!explicitOutput && task && !sensitive.test(context) && !youngUser(context)) {
    const fact = factualAnswer(contract);
    if (fact) return fact;
  }
  if (!contract.forbiddenTools?.length && !/\b(?:do not|don't|without|instead of|no code|mockup)\b/i.test(task)) {
    const specific = technical.find(t => t.match.test(task) && !t.exclude?.test(task) &&
      (t.topic !== 'authorization review' || /\b(?:web app|website|api|backend|server|endpoint|application)\b/i.test(task)) &&
      (!contract.formats?.length || (t.topic.startsWith('SQL ') && contract.formats.every(format => format === 'sql'))) &&
      (t.topic !== 'css alignment' || /\b(?:div|css|html|flexbox)\b/i.test(task)) &&
      (t.topic !== 'python profiling' || /\b(?:profil\w*|cpu|i\/?o.bound|bottleneck)\b/i.test(task)));
    if (specific?.topic === 'SQL injection prevention' && /\bdjango\b/i.test(task)) {
      return { ...specific, curated: 'security-bug-bounty/django-security' };
    }
    if (specific) return specific;
  }
  // A technology may be the subject of a lesson, not a request to change a project.
  if (/^(?:please |can you |could you )?(?:teach me|quiz me|tutor me|help me (?:learn|study)|how (?:can|do) i learn)\b/i.test(task) &&
      !contract.formats?.length && !contract.forbiddenTools?.length && !/\b(?:deploy|ship|deliver|edit my|fix my)\b/i.test(task)) {
    return topics.find(t => t.topic === 'study strategies');
  }
  if (/\b(?:create|make|design|draw|redesign|print)\b.{0,48}\b(?:food|nutrition(?:al)? facts?) labels?\b/i.test(task)) return;
  const personalContext = task.replace(/\bsoftware (?:engineer|developer|programmer)\b/gi, '');
  const paperLookup = /^(?:how (?:do|can) i )?(?:find|search for|locate) (?:research )?(?:papers?|articles?|studies)\b/i.test(task);
  const lookup = foodQuestion(task) || /\b(?:citation|citing|research papers?|scientific papers?|scholarly articles?|nutrition(?:al)? (?:info|information|values?))\b/i.test(task) &&
    !/\b(?:build|design|create|implement|code|develop|integrate|make|scrape|deploy|redesign|debug|programming|write|monitor|fix)\b/i.test(task);
  if (contract.project?.stack?.length || (!lookup && /\b(?:website|database)\b/i.test(task)) || (!paperLookup && /\bimplement\b/i.test(task)) || /\b(?:app|software|web page|api|plugin|codebase|component|debug|dashboard|webpage|instead of|(?:do not|don['’]t|never) (?:make|create|plan|write|draft|suggest|give)|without (?:an? )?(?:meal plan|workout|email|presentation|spreadsheet))\b/i.test(personalContext)) return;
  // When the user converts a source to a new form, route on the output.
  const conversion = task.match(/\b(?:turn|convert|transform|rewrite|change)\b.{1,160}?\binto\s+(.+)/i);
  const output = (conversion?.[1] || (requested && !task.includes(requested) ? requested : task)).replace(
    /\b(?:no|skip|exclude|avoid|not|without) (?:a |an )?(?:meal plans?|workout(?: routine)?s?|fitness plans?|exercise routines?|grocery lists?)\b/gi, '');
  const matches = t => t.match.test(output) && (!t.requires || t.requires.test(output)) && !t.exclude?.test(task);
  // A personal request with risk signals can miss all of the exercise patterns.
  // Keep it out of the general skill fallback as well as external discovery.
  if ((sensitive.test(task) || youngUser(task)) && /\b(?:exercises?|workouts?|gym|strength training|weightlift\w*|jogging|running)\b/i.test(task) &&
      !/\b(?:research|studies|evidence|articles?|essay|write|translate|edit|summarize|poem|fiction|story|python|programming|code|server)\b/i.test(task)) {
    const guarded = personalPlan(topics.find(t => t.topic === 'physical activity planner'), contract);
    if (guarded.sensitive) return { ...guarded, outputKind: contract.deliverables[0].kind, localOnly: true };
  }
  const kind = contract.deliverables[0].kind;
  const foodSource = ['static-graphic', 'web-site', 'web-redesign'].includes(kind) && foodQuestion(task) &&
    !contract.tools?.length && !contract.formats?.length;
  const selected = foodSource ? topics.find(t => t.topic === 'food composition') : topics.find(matches);
  if (selected?.topic === 'activity guidance' &&
      !/\b(?:exercise|fitness|health\w*|benefits?|active|every day|daily|poses?|stretches|yoga|endurance)\b/i.test(task)) return;
  if (selected && contract.tools?.length && !['excel spreadsheet', 'powerpoint slides', 'word document', 'lesson planning', 'study strategies'].includes(selected.topic) &&
      contract.tools.some(t => ['excel', 'powerpoint', 'google-sheets', 'google-docs'].includes(t))) return;
  if (selected && contract.formats?.length && !contract.formats.every(format =>
    ['plain-text', 'markdown'].includes(format) || selected.skill?.endsWith('/' + format))) return;
  if (selected && contract.forbiddenTools?.some(tool => selected.topic.split(' ').includes(tool))) return;
  if (selected?.topic === 'study strategies' && /\bstudy (?:plan|schedule)\b/i.test(task)) {
    return { ...selected, check: 'Divide topics across the available days. Schedule short recall sessions, spaced review and a final practice test. Revisit missed answers.' };
  }
  if (selected?.resource === 'purdue-email' && /\b(?:job application|apply for|networking|persuasive|donation)\b/i.test(task)) {
    return { ...selected, skill: 'thegauravmahto/claude_email_skill/writing-persuasive-emails',
      check: 'State the purpose, give a specific reason for contacting this recipient and make one clear request. Preserve supplied facts and dates.' };
  }
  if (selected?.resource === 'purdue-email' && /\b(?:landlord|neighbor|neighbour|friend|apology|family)\b/i.test(task)) {
    return { ...selected, skill: null, check: 'Name the issue and requested action politely. Preserve facts and dates. Avoid invented commitments.' };
  }
  if (selected?.topic === 'academic literature search') {
    const medical = /\b(?:biomedical|clinical|medical|pubmed)\b/i.test(task);
    const check = selected.check || (
      /\b(?:latest|recent|newest|current)\b/i.test(task)
        ? 'In Google Scholar search the topic, filter by year and sort by date. Create an alert. Check publisher versions and corrections. Separate preprints from reviewed work.'
        : 'Join synonyms with OR, concepts with AND. Verify DOI, citation and passage. Compare design, findings and limitations. Flag gaps.');
    if (!selected.check && /\b(?:author|title|doi|bibliographic|exact reference)\b/i.test(task)) {
      return { ...selected, check: 'Search the exact title, then author and year. Match DOI, venue and version to the publisher. Flag ambiguous records.' };
    }
    if (selected.chaining && /\b(?:hosted on|specific (?:site|website|domain)|on a given website)\b/i.test(task)) {
      return { ...selected, check: 'Open “cited by” in Google Scholar. Check each result and its versions for the requested host. Deduplicate by DOI. Index coverage cannot guarantee a complete list.' };
    }
    if (!medical || selected.check) return { ...selected, check,
      reason: 'Search aid. Check primary sources.' };

    return { ...selected, check, reason: 'PubMed search only. Verify the original papers.', curated: 'research-science/scientific-db-pubmed-database',
      site: 'pubmed.ncbi.nlm.nih.gov', resource: 'pubmed-help' };
  }
  if (personal.has(selected?.resource)) {
    if (/\b(?:poems?|rhymes?|songs?|lyrics|stories|story|analogy|metaphor|tongue twister|slogan|joke|novel|javascript|python|programming|grammar|guitar|piano|language exercises?)\b/i.test(task)) return;
    if (foodSource) {
      const source = topics.find(t => t.topic === 'macro energy' && matches(t)) ||
        topics.find(t => t.topic === 'food labels' && matches(t)) || selected;
      return { ...personalPlan(source, contract), outputKind: kind };
    }
    const parts = topics.filter(t => personal.has(t.resource) && matches(t))
      .sort((a, b) => output.search(a.match) - output.search(b.match))
      .map(t => personalPlan(t, contract));
    // A calculation takes precedence over a passing mention of a recipe.
    const plan = parts.find(part => part.topic === 'food logging') ||
      parts.find(part => part.topic === 'macro energy') ||
      parts.find(part => part.topic === 'recipe nutrition') ||
      parts.find(part => part.resource === 'activity-planner' && parts[0].topic === 'activity guidance') || parts[0];
    if (plan.sensitive) return plan;
    const isExercise = part => ['activity-planner', 'nhs-strength', 'fitness-basics', 'nhs-run-walk'].includes(part.resource);
    const other = parts.find(part => isExercise(plan) !== isExercise(part));
    if (other) return { ...plan, inline: false, second: other };
    if (plan.resource === 'food-guide-recipes' && /\b(?:healthy|nutritious|nutrition)\b/i.test(task)) {
      return { ...plan, resource: 'healthy-recipes', site: 'medlineplus.gov' };
    }
    if (plan.resource === 'meal-planning' && /\bmeal (?:prep|plan) budget\b/i.test(task)) {
      return { ...plan, skill: 'anthropics/skills/xlsx', reason: 'Optional spreadsheet for totaling ingredient costs.' };
    }
    return plan;
  }
  if (selected?.topic === 'copy editing' && /\b(?:essay|article|tutorial|manuscript|blog post|rewrite|rephrase|polish)\b/i.test(task)) {
    return { ...selected, skill: 'timonwa/writing-skills/editing-standards' };
  }
  return selected;
}

const prioritySkills = [...new Set([...topics, ...technical].filter(t => t.skill).map(t => 'federated/' + t.skill))];
prioritySkills.push('federated/thegauravmahto/claude_email_skill/writing-persuasive-emails');
module.exports = { everydayTopic, sensitive, prioritySkills };

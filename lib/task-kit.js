'use strict';

const { createRouter } = require('./task-router');
const { parseIntent, inputSchema, canonicalTool, canonicalFormat } = require('./intent-contract');
const { indexCandidates } = require('./task-retrieval');
const { analyze, search: hybridSearch, similarities, coversRareTerms } = require('./hybrid-search');
const { evidenceGap, incidentalOutput } = require('./factual');
const { everydayTopic } = require('./everyday');
const { normalizeBrief, needsClarification } = require('./brief-normalize');
const { local, openResources, toolResources, roleByStage, whenByRole } = require('./task-capabilities');
const { mayDeliver, isPermissive } = require('./catalog-policy');
const { personaPacks } = require('./persona-packs');
const { getFederatedSkill, listFederated } = require('./federation');
const { curatedIdDeliverables, deliverableEquivalence, extractDeliverables, extractDomain, canonicalTool: taxonomyTool } = require('./atlas-taxonomy');
const { skills } = require('../registry/skills.json');
const { resources } = require('../registry/resources.json');
const { workflows } = require('../workflows/routes.json');

const recommend = createRouter(skills, resources);
const workflowById = new Map(workflows.map((workflow) => [workflow.id, workflow]));
const skillById = new Map(skills.map((item) => [item.id, item]));
const resourceById = new Map(resources.map((item) => [item.id, item]));
const { outOfPublisherScope, outOfScope } = require('./skill-scope');
const unique = (values) => [...new Set(values)];
const terse = (value, limit = 95) => value.length <= limit ? value : value.slice(0, limit - 1).replace(/\s+\S*$/, '') + '…';

const titles = new Map(workflows.map(({ id, title }) => [id, title]));
const reasons = {
  scope: 'Define scope and acceptance criteria.', plan: 'Order testable implementation slices.',
  design: 'Set a direction from content and constraints.', implement: 'Implement a focused, stack-native change.',
  verify: 'Verify the output with relevant checks.', draft: 'Shape the draft around the source material.',
};
const stageName = (id) => id.split('/').at(-1);
const excludedByDesign = new Set(['feature', 'debug', 'mobile-app', 'tests', 'mcp-server', 'dbt-tests', 'dbt-model', 'generative-art']);
const toolsExcludedByBudget = {
  free: new Set(['premiere-pro', 'after-effects', 'illustrator', 'photoshop', 'indesign', 'affinity-designer', 'final-cut-pro', 'bigquery',
    'coreldraw', 'incopy', 'alteryx', 'sketch', 'cinema-4d', 'maya', 'houdini', 'logic-pro', 'adobe-audition', 'camtasia', 'vegas-pro',
    'spss', 'stata', 'matlab']),
  'open-source': new Set(['davinci-resolve', 'premiere-pro', 'after-effects', 'illustrator', 'photoshop', 'indesign', 'affinity-designer',
    'final-cut-pro', 'figma', 'canva', 'capcut', 'remotion', 'bigquery', 'google-docs', 'mailchimp', 'substack', 'vercel', 'netlify',
    'shopify', 'squarespace', 'wix', 'framer', 'webflow', 'rive', 'spline', 'linear', 'jira', 'obsidian', 'google-sheets',
    'sketch', 'coreldraw', 'incopy', 'alteryx', 'looker', 'tableau', 'power-bi', 'cinema-4d', 'maya', 'houdini', 'logic-pro',
    'adobe-audition', 'camtasia', 'vegas-pro', 'protopie', 'zeplin', 'axure', 'balsamiq', 'spss', 'stata', 'matlab', 'excel', 'powerpoint',
    'terraform', 'cloudformation', 'aws-cdk', 'bicep', 'datadog', 'splunk', 'new-relic', 'pagerduty', 'bamboo-specs']),
};
const proprietaryDesktopTools = new Set([
  'after-effects', 'premiere-pro', 'final-cut-pro', 'davinci-resolve', 'illustrator', 'photoshop',
  'indesign', 'affinity-designer', 'affinity-photo', 'affinity-publisher', 'sketch', 'coreldraw',
  'alteryx', 'incopy', 'aegisub', 'bamboo-specs', 'cinema-4d', 'maya', 'houdini', 'camtasia', 'vegas-pro',
  'keynote', 'descript', 'topaz', 'screenflow', 'filmora', 'media-composer', 'runway', 'elevenlabs',
  'cloudformation', 'aws-cdk', 'bicep', 'shotcut', 'openshot', 'imovie', 'clipchamp', 'lumafusion',
  'hitfilm', 'heygen', 'synthesia', 'sora',
  'figma', 'canva', 'framer', 'webflow', 'rive', 'spline', 'procreate', 'pixelmator', 'xd', 'lightroom',
  'tableau', 'power-bi', 'looker', 'excel', 'powerpoint', 'reaper', 'logic-pro', 'ableton',
  'protopie', 'zeplin', 'axure', 'balsamiq', 'unity', 'unreal', 'godot', 'spss', 'stata', 'matlab',
]);
const genericStacks = new Set(['react', 'nextjs', 'html', 'css', 'javascript', 'typescript', 'python', 'nodejs', 'ruby', 'swift', 'go', 'rust',
  'kotlin', 'tailwindcss', 'vue', 'svelte', 'angular', 'astro']);
const freeTools = new Set([...genericStacks, 'davinci-resolve', 'figma', 'chrome', 'devtools', 'husky', 'lint-staged', 'git',
  'swiftui', 'linear', 'jira', 'linkedin', 'instagram', 'x', 'remotion', 'svelte', 'dbt', 'dbt-core', 'dbt-cloud',
  'docker', 'playwright', 'expo', 'prettier', 'eslint']);
const openTools = new Set([...genericStacks].filter((tool) => tool !== 'swift').concat(
  ['swift', 'git', 'husky', 'lint-staged', 'dbt', 'dbt-core', 'playwright', 'expo', 'prettier', 'eslint']));
const skillTools = new Map([
  ['ui-ux/framer-motion-animator', ['react', 'nextjs', 'motion']],
  ['frontend/vercel-react-best-practices', ['react', 'nextjs']],
  ['mobile/flutter-architecture', ['flutter']], ['mobile/react-native-skills', ['react-native']],
  ['backend-api/supabase-postgres-best-practices', ['postgresql', 'supabase']],
  ['backend-api/prisma-client-api', ['prisma']], ['backend-api/dbt-analytics-engineering', ['dbt', 'dbt-core']],
  ['media/hyperframes', ['hyperframes']], ['media/algorithmic-art', ['p5js']],
  ['backend-api/dbt-job-troubleshooting', ['dbt', 'dbt-cloud']],
  ['backend-api/prisma-orm-setup', ['prisma', 'postgresql']],
  ['backend-api/neon-auth', ['neon']], ['mobile/write-swift', ['swiftui', 'swift']],
  ['frontend/react-view-transitions', ['react', 'nextjs']],
  ['frontend/fixing-metadata', ['react', 'nextjs']],
  ['frontend/debug-optimize-lcp', ['react', 'nextjs', 'chrome', 'devtools']],
  ['frontend/dataviz', ['react', 'd3', 'html', 'css', 'javascript', 'typescript']],
  ['frontend/web-artifacts-builder', ['react', 'nextjs', 'tailwindcss', 'shadcn', 'html', 'css']],
  ['frontend/frontend-ui-engineering', ['html', 'css', 'react', 'nextjs', 'tailwindcss']],
  ['ui-ux/animate', ['react', 'nextjs', 'motion']],
  ['ui-ux/gestures', ['react', 'motion']],
  ['ui-ux/ui-ux-pro-max', ['gsap', 'html', 'css', 'react']],
  ['automations/chrome-devtools', ['chrome', 'devtools']],
  ['automations/webapp-testing', ['playwright']],
  ['automations/browser-testing-with-devtools', ['chrome', 'devtools']],
  ['engineering-ops/using-git-worktrees', ['git']],
  ['engineering-ops/git-workflow-and-versioning', ['git']],
  ['engineering-ops/finishing-a-development-branch', ['git']],
  ['engineering-ops/setup-pre-commit', ['husky', 'lint-staged', 'git']],
  ['engineering-ops/code-review', ['typescript', 'javascript']],
  ['engineering-ops/code-review-and-quality', ['typescript', 'javascript']],
  ['engineering-ops/test-driven-development', ['vitest', 'jest', 'pytest']],
  ['backend-api/supabase', ['supabase', 'postgresql']],
  ['frontend/threejs-fundamentals', ['threejs', 'javascript', 'typescript']],
  ['frontend/threejs-interaction', ['threejs', 'javascript', 'typescript']],
  ['ui-ux/theme-factory', ['html', 'css']],
  ['ui-ux/taste-skill', ['html', 'css', 'react', 'nextjs', 'tailwindcss']],
  ['ui-ux/apple-design', ['html', 'css', 'react', 'swiftui']],
  ['ui-ux/fixing-motion-performance', ['css', 'html', 'react', 'motion']],
  ['mobile/animate-expo', ['react-native', 'expo', 'reanimated']],
]);
const resourceTools = new Map(resources.map(({ id }) => [id, Object.keys(toolResources).filter((tool) => toolResources[tool].includes(id))]));

const baseSkill = (id, reason) => {
  const skill = skillById.get(id);
  if (!skill || !mayDeliver(skill)) return null;
  return { id, reason: terse(reason || skill.description), license: skill.license };
};
const baseResource = (id) => {
  const resource = resourceById.get(id);
  return resource ? { id, name: resource.name, url: resource.url, why: terse(resource.why || resource.description), pricing: resource.pricing } : null;
};
const hasIntersection = (left, right) => left.some((item) => right.includes(item));
const skillAllowed = (id, { forbiddenTools }) => !hasIntersection(skillTools.get(id) || [], forbiddenTools);
const resourceAllowed = (id, { budget, constraints, forbiddenTools }) => {
  // Resource entries are remote links, including those attached by tool-specific stages.
  if (constraints.includes('no-cloud')) return false;
  const resource = resourceById.get(id);
  if (!resource || hasIntersection(resourceTools.get(id) || [], forbiddenTools) || forbiddenTools.includes(id)) return false;
  if ((budget === 'free' || constraints.includes('free-resources-only')) && resource.pricing !== 'free') return false;
  return budget !== 'open-source' || openResources.has(id);
};
const lockToolEvidence = (tool) => !['html', 'css', 'python', 'typescript', 'javascript', 'nodejs', 'dbt', 'dbt-core', 'vitest', 'jest', 'pytest'].includes(tool);
const runtimeStacks = new Set(['html', 'css', 'javascript', 'typescript', 'python', 'nodejs']);
const proprietaryFormats = new Set(['drp', 'drt', 'prproj', 'fcpxml', 'aep', 'edl', 'aaf', 'otio', 'omf', 'xml-timeline', 'sketch', 'fig', 'indd', 'cdr', 'afdesign', 'yxmd', 'incopy', 'psd', 'ai', 'pdf-x', 'pptx', 'xlsx', 'docx', 'ass', 'lottie-json']);
const autoAttachTools = new Set(['tailwindcss', 'typescript', 'shadcn', 'drizzle',
  'postgresql', 'supabase', 'prisma', 'openapi', 'dbt', 'dbt-core', 'duckdb', 'docker', 'playwright',
  'gsap', 'chrome', 'devtools', 'astro', 'svelte', 'vue', 'kotlin', 'swift',
  'react-three-fiber', 'drei', 'lenis', 'roughjs', 'zod', 'redis', 'biome', 'eslint', 'prettier', 'vite',
  'lucide', 'phosphor-icons', 'heroicons', 'google-fonts', 'fontshare', 'coolors', 'realtime-colors',
  'radix-ui', 'excalidraw', 'trufflehog', 'snyk', 'osv-scanner', 'dependabot', 'codeql', 'owasp-top-10',
  'temporal', 'inngest', 'trigger-dev', 'n8n', 'puppeteer', 'firecrawl', 'crawl4ai', 'vulture', 'deptry', 'ts-prune']);
const openDeliverableFormats = new Set([
  'plain-text', 'markdown', 'html', 'css', 'tsx', 'jsx', 'typescript', 'javascript', 'json', 'yaml', 'sql',
  'mp4', 'mov', 'mkv', 'webm', 'h264', 'h265', 'prores', 'aac', 'wav', 'mp3', 'flac', 'srt', 'vtt', 'gif',
  'png', 'jpg', 'webp', 'svg', 'pdf', 'csv', 'mermaid',
]);
const genericFormats = new Set(['plain-text', 'markdown', 'html', 'css', 'tsx', 'jsx', 'typescript', 'javascript', 'json', 'yaml', 'sql']);
const disabled = (item, contract) => (contract.constraints.includes('no-deployment') && item.kind === 'deploy') ||
  (contract.constraints.includes('no-implementation') && (excludedByDesign.has(item.kind) || item.effect === 'implementation'));

function toolAllowedByBudget(tool, contract) {
  const { budget, constraints } = contract;
  if (budget === 'any') return true;
  if (toolsExcludedByBudget[budget].has(tool)) return false;
  if (budget === 'open-source' && !openTools.has(tool) &&
    !(toolResources[tool] || []).some((id) => openResources.has(id))) return false;
  if (budget === 'free' || constraints.includes('free-resources-only')) {
    if (toolsExcludedByBudget.free.has(tool)) return false;
    return freeTools.has(tool) || openTools.has(tool) ||
      (toolResources[tool] || []).some((id) => resourceById.get(id)?.pricing === 'free');
  }
  return true;
}

const routerToAtlas = {
  'web-site': ['web-design', 'web-site'],
  'web-redesign': ['web-redesign', 'web-design'],
  'ui-design': ['web-design', 'ui-design', 'component-design'],
  'ui-review': ['accessibility-audit', 'web-design'],
  'accessibility-review': ['accessibility-audit'],
  'design-system-astryx': ['design-system', 'component-design', 'ui-design'],
  'animation-vocabulary': ['ui-animation'],
  'pick-ui-library': ['component-design', 'ui-design'],
  'reusable-theme': ['design-system', 'presentation'],
  'component-composition': ['component-design', 'ui-design'],
  'react-performance': ['performance-optimization', 'component-design'],
  'web-artifact': ['web-design', 'ui-design'],
  'user-doc': ['editorial-writing', 'documentation'],
  'sop-doc': ['documentation', 'editorial-writing'],
  'apple-motion': ['ui-animation', 'web-design'],
  'emil-polish': ['ui-animation', 'ui-design', 'component-design'],
  'durable-tests': ['tdd', 'testing'],
  'animation-opportunities': ['ui-animation'],
  'motion-review': ['ui-animation'],
  'devtools-inspect': ['browser-testing'],
  'finish-branch': ['release-plan'],
  'neon-postgres': ['database-schema', 'api-integration'],
  'mobile-expo-animation': ['ui-animation', 'mobile-app'],
  'architecture-improve': ['architecture-design', 'code-review', 'feature'],
  'security-diff-review': ['security-audit', 'code-review'],
  'ui-polish-deslop': ['web-design', 'web-redesign', 'ui-design', 'component-design'],
  'create-canvas': ['ui-design', 'web-design'],
  'constraint-bar': ['planning'],
  'source-docs-grounding': ['planning', 'documentation'],
  'git-hooks-claude': ['pre-commit'],
  'git-uncommitted': ['release-plan'],
  'prisma-client': ['prisma-setup', 'database-schema'],
  'performance-web': ['performance-optimization'],
  performance: ['performance-optimization'],
  feature: ['feature', 'component-design', 'api-integration'],
  api: ['database-schema', 'openapi-spec', 'api', 'api-integration'],
  debug: ['debugging', 'memory-leak-debugging'],
  'code-review': ['code-review'],
  documentation: ['documentation'],
  tests: ['tdd', 'testing'],
  'browser-tests': ['browser-testing'],
  'release-plan': ['release-plan', 'rollback-runbook', 'release-review'],
  'ci-cd': ['ci-cd'],
  'sql-optimization': ['database-schema', 'data-analysis', 'performance-optimization'],
  'data-analysis': ['data-analysis', 'research-synthesis'],
  'research-synthesis': ['research-synthesis'],
  'web-metadata': ['web-metadata', 'seo-optimization'],
  'seo-optimization': ['seo-optimization', 'web-metadata'],
  'email-marketing': ['email-marketing', 'newsletter'],
  'motion-performance': ['ui-animation', 'performance-optimization'],
  'motion-gestures': ['ui-animation'],
  'static-graphic': ['poster-design', 'print-design', 'static-graphic'],
  'brand-guide': ['brand-identity', 'brand-guide'],
  'design-system-doc': ['design-system', 'design-system-doc'],
  presentation: ['presentation', 'document-processing'],
  spreadsheet: ['document-processing'],
  'media-transcription': ['video-captions'],
  'video-export': ['video-edit', 'video-transcode', 'video-export'],
  captions: ['video-captions', 'captions'],
  'dbt-tests': ['dbt-testing', 'dbt-tests'],
  'dbt-model': ['dbt-modeling', 'dbt-model', 'data-engineering'],
  'dbt-cloud-debug': ['dbt-troubleshooting'],
  'memory-diagnostics': ['memory-leak-debugging'],
  'git-hooks': ['pre-commit', 'git-hooks'],
  'git-worktree': ['git-worktree'],
  'defensive-audit': ['security-audit'],
  architecture: ['architecture-design', 'architecture'],
  'domain-model': ['domain-modeling'],
  'architecture-decision': ['adr'],
  article: ['editorial-writing', 'article'],
  newsletter: ['newsletter', 'email-marketing'],
  'internal-communications': ['internal-comms', 'internal-communications'],
  'dead-code': ['dead-code'],
  'motion-video': ['motion-video', '3d-scene'],
  'ui-animation': ['ui-animation'],
  plan: ['planning', 'plan'],
  'social-copy': ['social-copy', 'linkedin-post', 'instagram-copy', 'x-thread'],
  'cold-email': ['cold-email'],
  'linkedin-profile': ['linkedin-profile'],
  'resolve-edit': ['video-edit'],
  'resolve-grade': ['color-grade'],
  'ae-expression': ['motion-video'],
  'docker-build': ['container-build'],
  'data-visualization': ['data-visualization'],
  'mobile-app': ['mobile-app'],
  deploy: ['deploy', 'infrastructure-ops'],
  'infrastructure-ops': ['infrastructure-ops', 'deploy'],
  observability: ['observability', 'infrastructure-ops'],
};

const atlasToRouter = new Map();
for (const [routerKind, atlasDelivs] of Object.entries(routerToAtlas)) {
  for (const d of atlasDelivs) {
    if (!atlasToRouter.has(d)) atlasToRouter.set(d, new Set());
    atlasToRouter.get(d).add(routerKind);
  }
}

function expandCandidateDeliverables(delivs = []) {
  const expanded = new Set();
  for (const d of delivs) {
    if (!d) continue;
    expanded.add(d);
    for (const eq of deliverableEquivalence[d] || []) expanded.add(eq);
    for (const rk of atlasToRouter.get(d) || []) expanded.add(rk);
  }
  return [...expanded];
}

const curatedSkillExtras = {
  'ui-ux/brand-guidelines': { tools: ['css', 'html'], formats: ['markdown', 'plain-text'], stage: 'design' },
  'ui-ux/anthropic-design': { tools: ['css', 'html'], formats: ['markdown', 'plain-text'], stage: 'design' },
  'ui-ux/impeccable': { tools: ['html', 'css', 'react', 'nextjs'], formats: ['html'], stackCompatible: true, stage: 'design' },
  'ui-ux/improve-ui': { tools: ['html', 'css', 'react', 'nextjs'], formats: ['html'], stackCompatible: true, stage: 'design' },
  'ui-ux/hi-fi-design': { tools: ['html', 'css', 'react', 'nextjs'], formats: ['html'], stackCompatible: true, stage: 'design' },
  'ui-ux/baseline-ui': { tools: ['html', 'css', 'react', 'nextjs'], formats: ['html'], stackCompatible: true, stage: 'design' },
  'ui-ux/animate': { tools: ['motion', 'react', 'nextjs', 'css', 'html'], formats: ['tsx', 'jsx', 'html', 'css'], stackCompatible: true, stage: 'design' },
  'ui-ux/improve-animations': { tools: ['motion', 'react', 'nextjs', 'css', 'html'], formats: ['tsx', 'jsx', 'html', 'css'], stackCompatible: true, stage: 'design' },
  'frontend/composition-patterns': { tools: ['react', 'nextjs'], formats: ['tsx', 'jsx'], stackCompatible: true, stage: 'design' },
  'planning/writing-plans': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'engineering-ops/git-workflow-and-versioning': { tools: ['git'], formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'release' },
  'engineering-ops/finishing-a-development-branch': { tools: ['git'], formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'release' },
  'backend-api/neon': { tools: ['neon', 'postgresql'], formats: ['sql', 'typescript'], stackCompatible: true, stage: 'build' },
  'backend-api/neon-postgres': { tools: ['neon', 'postgresql'], formats: ['sql'], stackCompatible: true, stage: 'build' },
  'engineering-ops/tdd': { tools: ['vitest', 'jest', 'pytest'], stackCompatible: true, stage: 'test' },
  'architecture/api-and-interface-design': { tools: ['openapi', 'postgresql'], formats: ['yaml', 'json', 'sql', 'markdown'], stackCompatible: true, stage: 'design' },
  'social-media/anthropic-docs': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'build' },
  'frontend/web-artifacts-builder': { tools: ['react', 'nextjs', 'tailwindcss', 'shadcn', 'html', 'css'], formats: ['html', 'tsx', 'jsx'], stackCompatible: true, stage: 'build' },
  'frontend/frontend-ui-engineering': { tools: ['html', 'css', 'react', 'nextjs', 'tailwindcss'], formats: ['html', 'tsx', 'jsx'], stackCompatible: true, stage: 'build' },
  'frontend/dataviz': { tools: ['react', 'd3', 'html', 'css', 'javascript', 'typescript'], formats: ['html', 'svg', 'png'], stackCompatible: true, stage: 'design' },
  'ui-ux/gestures': { tools: ['react', 'motion'], formats: ['tsx', 'jsx', 'typescript'], stackCompatible: true, stage: 'build' },
  'automations/chrome-devtools': { tools: ['chrome', 'devtools'], formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'test' },
  'ui-ux/ui-ux-pro-max': { tools: ['gsap', 'html', 'css', 'react', 'tailwindcss'], formats: ['html', 'tsx', 'jsx'], stackCompatible: true, stage: 'design' },
  'ui-ux/theme-factory': { tools: ['html', 'css'], formats: ['html', 'pptx', 'pdf', 'markdown'], stackCompatible: true, stage: 'design' },
  'ui-ux/astryx': { tools: ['react', 'typescript', 'html', 'css'], formats: ['tsx', 'jsx', 'html', 'css', 'markdown'], stackCompatible: true, stage: 'design' },
  'ui-ux/animation-vocabulary': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'design' },
  'ui-ux/pick-ui-library': { tools: ['react', 'nextjs', 'typescript', 'tailwindcss'], formats: ['tsx', 'jsx', 'markdown', 'plain-text'], stackCompatible: true, stage: 'design' },
  'engineering-ops/git-guardrails': { tools: ['claude', 'git'], formats: ['json', 'markdown', 'plain-text'], stackCompatible: true, stage: 'build' },
  'backend-api/prisma-client-api': { tools: ['prisma', 'postgresql', 'typescript', 'javascript', 'nodejs'], formats: ['typescript', 'prisma', 'markdown'], stackCompatible: true, stage: 'build' },
  'engineering-ops/code-review-and-quality': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'planning/brainstorming': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'planning/research': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'mobile/react-native-skills': { tools: ['react-native', 'expo'], formats: ['tsx', 'jsx'], stackCompatible: true, stage: 'build' },
  'mobile/animate-expo': { tools: ['react-native', 'expo', 'reanimated'], formats: ['tsx', 'jsx'], stackCompatible: true, stage: 'build' },
  'engineering-ops/durable-test-collateral': { formats: ['typescript', 'javascript', 'python', 'markdown', 'plain-text'], stackCompatible: true, stage: 'test' },
  'engineering-ops/diagnosing-bugs': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'engineering-ops/debugging-and-error-recovery': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'engineering-ops/deprecation-and-migration': { formats: ['sql', 'typescript', 'markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'architecture/improve-codebase-architecture': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'architecture/domain-modeling': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'design' },
  'planning/to-spec': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'ui-ux/review-animations': { tools: ['motion', 'react', 'css', 'html'], formats: ['tsx', 'jsx', 'css', 'html', 'markdown'], stackCompatible: true, stage: 'review' },
  'ui-ux/fixing-motion-performance': { tools: ['motion', 'react', 'css', 'html'], formats: ['tsx', 'jsx', 'css', 'html', 'markdown'], stackCompatible: true, stage: 'review' },
  'mobile/mobile-native': { tools: ['html', 'css'], formats: ['html', 'css', 'tsx'], stackCompatible: true, stage: 'build' },
  'security-bug-bounty/anthropic-security-review': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'automations/browser-testing-with-devtools': { tools: ['chrome', 'devtools'], formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'test' },
  'social-media/writing-beats': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'build' },
  'ui-ux/framer-ui-skills': { tools: ['html', 'css', 'react', 'nextjs', 'tailwindcss'], formats: ['html', 'tsx', 'jsx', 'css'], stackCompatible: true, stage: 'design' },
  'ui-ux/linear-ui-skills': { tools: ['html', 'css', 'react', 'nextjs', 'tailwindcss'], formats: ['html', 'tsx', 'jsx', 'css'], stackCompatible: true, stage: 'design' },
  'ui-ux/create-canvas': { tools: ['html', 'css', 'react'], formats: ['html', 'tsx'], stackCompatible: true, stage: 'design' },
  'planning/constraint-driven-development': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'engineering-ops/source-driven-development': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'plan' },
  'engineering-ops/anthropic-code-review': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'review' },
  'social-media/writing-fragments': { formats: ['markdown', 'plain-text'], stackCompatible: true, stage: 'build' },
};

const curatedActionTools = {
  'ui-ux/impeccable': [],
};

const curatedExtraDeliverables = {
  'planning/research': ['research-synthesis', 'planning'],
  'planning/planning-and-task-breakdown': ['planning'],
  'planning/to-tickets': ['planning'],
  'engineering-ops/pr': ['pr-summary'],
  'engineering-ops/code-simplification': ['code-review', 'feature'],
  'engineering-ops/incremental-implementation': ['feature'],
  'engineering-ops/requesting-code-review': ['code-review'],
  'engineering-ops/git-workflow-and-versioning': ['release-plan'],
  'engineering-ops/implement': ['feature'],
  'engineering-ops/implement-spec': ['feature'],
  'engineering-ops/anthropic-simplify': ['code-review'],
  'engineering-ops/anthropic-verify': ['tdd', 'release-review'],
  'ui-ux/refactoring-ui': ['web-design', 'web-redesign'],
  'ui-ux/ui-ux-pro-max': ['web-design', 'web-redesign', 'ui-design'],
  'ui-ux/emil-design-eng': ['web-design', 'ui-design', 'ui-animation'],
  'ui-ux/taste-skill': ['web-design', 'web-redesign', 'ui-design'],
  'ui-ux/apple-design': ['web-design', 'ui-design', 'ui-animation'],
  'ui-ux/theme-factory': ['design-system', 'presentation'],
  'ui-ux/fixing-motion-performance': ['ui-animation', 'performance-optimization'],
  'ui-ux/find-animation-opportunities': ['ui-animation'],
  'frontend/generative-ui': ['data-visualization', 'web-design'],
  'agent-tooling/writing-for-agents': ['documentation', 'skill-authoring'],
  'backend-api/supabase': ['database-schema', 'api-integration'],
  'backend-api/neon': ['database-schema', 'api-integration'],
  'backend-api/neon-auth': ['feature', 'api-integration'],
};

function curatedDirectCandidates() {
  const results = [];
  const pushCurated = (id, extra = {}) => {
    const skill = skillById.get(id);
    if (!skill || !mayDeliver(skill)) return;
    const extracted = extractDeliverables([skill.name, skill.description].filter(Boolean).join(' '));
    const rawDeliverables = curatedExtraDeliverables[id]?.length ? curatedExtraDeliverables[id]
      : curatedIdDeliverables[id]?.length ? curatedIdDeliverables[id] : extracted;
    const deliverables = expandCandidateDeliverables(rawDeliverables);
    if (!deliverables.length) return;
    results.push({
      id: 'curated:' + id,
      kind: deliverables[0],
      rawDeliverables,
      deliverables,
      title: skill.name,
      description: skill.description,
      tags: skill.tags || [],
      tools: extra.tools || [],
      formats: extra.formats || ['markdown', 'plain-text'],
      stackCompatible: extra.stackCompatible ?? true,
      curatedSkill: true,
      stages: [{
        id: extra.stage || 'build',
        role: extra.stage || 'build',
        when: whenByRole[extra.stage || 'build'] || whenByRole.build,
        check: 'Verify the requested output and constraints against ' + id + '.',
        skillIds: [id],
        resourceIds: [],
      }],
    });
  };
  const skippedMetaCurated = new Set([
    'planning/requirements-clarification', 'planning/interview-me', 'planning/wait-what',
    'planning/retro', 'planning/triage', 'planning/goal', 'planning/greenfield-project-scaffolding',
    'planning/executing-plans', 'planning/autopilot',
    'agent-tooling/rename-chat', 'agent-tooling/shell', 'agent-tooling/onboard', 'agent-tooling/new-repo',
    'agent-tooling/share', 'agent-tooling/origin', 'agent-tooling/statusline', 'agent-tooling/update-cli-config',
    'agent-tooling/update-cursor-settings', 'agent-tooling/loop', 'agent-tooling/automate', 'agent-tooling/babysit',
    'automations/agent-reach',
  ]);
  for (const [id, extra] of Object.entries(curatedSkillExtras)) pushCurated(id, extra);
  for (const skill of skills) {
    if (!mayDeliver(skill) || Object.hasOwn(curatedSkillExtras, skill.id) ||
        skill.id.startsWith('orchestrator/') || skippedMetaCurated.has(skill.id)) continue;
    pushCurated(skill.id);
  }
  return results;
}

function enrich(candidate) {
  const baseStages = candidate.stages || workflowById.get(candidate.workflow)?.stages.map((stage) => ({
    skillIds: stage.skill ? [stage.skill] : [], resourceIds: stage.resources || [],
  })) || [];
  const entries = baseStages.flatMap(({ skillIds, resourceIds }) => [
    ...skillIds.map((id) => skillById.get(id)), ...resourceIds.map((id) => resourceById.get(id)),
  ]).filter(Boolean);
  return {
    ...candidate,
    deliverables: candidate.deliverables || expandCandidateDeliverables([candidate.kind]),
    title: candidate.title || titles.get(candidate.workflow) || candidate.id,
    description: candidate.description || entries.map((item) => item.description).join(' '),
    tags: candidate.tags || unique(entries.flatMap((item) => item.tags || [])),
  };
}

const retrieveLocal = indexCandidates([...local, ...curatedDirectCandidates()].map(enrich));

function canonicalFederated(entry) {
  if (!entry || !entry.id?.startsWith('federated/') || !isPermissive(entry.license)) return null;
  const rawDeliverables = entry.deliverables || [];
  const tools = (entry.tools || []).map((t) => canonicalTool(taxonomyTool(t)));
  const formats = (entry.formats || []).map(canonicalFormat);
  return {
    ...entry,
    rawDeliverables,
    deliverables: expandCandidateDeliverables(rawDeliverables),
    tools,
    formats,
    stackCompatible: true,
    federated: true,
  };
}

const routerConstraints = new Set(['no-deployment', 'design-only', 'no-implementation', 'free-resources-only']);
function getLocalStages(candidate, contract) {
  if (candidate.stages) return candidate.stages;
  const stack = contract.project.stack.map((tool) => ({ nextjs: 'Next.js', 'react-native': 'React Native' })[tool] || tool);
  const topics = unique([...stack, ...contract.topics, ...contract.tools]).slice(0, 12);
  const constraints = contract.constraints.filter((item) => routerConstraints.has(item));
  const action = candidate.workflow;
  const actions = [action];
  if (action === 'api-data' && /\b(?:implement|build)\b/i.test(contract.task)) actions.push('feature');
  const intent = { actions, projectState: contract.project.state, deliverables: [candidate.kind], stack: stack.slice(0, 12), topics, constraints };
  if (action === 'new-web-project' && intent.projectState === 'existing') intent.projectState = 'unknown';
  const plan = recommend({ task: contract.task, intent });
  return (plan.stages || []).map((entry) => ({
    id: entry.id,
    role: roleByStage[stageName(entry.id)] || 'build',
    check: entry.check,
    when: whenByRole[roleByStage[stageName(entry.id)] || 'build'],
    skillIds: entry.skills.map(({ id }) => id),
    resourceIds: entry.resources.map(({ id }) => id),
    reasons: Object.fromEntries(entry.skills.map(({ id, reason }) => [id, reason])),
    capability: entry.effect,
  }));
}

function qualityGaps(contract, request, stages) {
  if (!contract.qualityBar.length) return [];
  const checks = stages.map((stage) => stage.check.toLowerCase()).join(' ');
  const evidence = [
    [/\b(?:keyboard|focus|accessibility|a11y|wcag|contrast)\b/i, /keyboard|focus|contrast|accessibility/],
    [/\b(?:responsive|mobile|desktop)\b/i, /phone|desktop|responsive|mobile|narrow/],
    [/\b(?:frame rate|fps|frame count|dimensions|resolution|duration|sync)\b/i, /frame|length|dimensions|sync|timing/],
    [/\b(?:loudness|peak|noise)\b/i, /loudness|peak|filtering/],
    [/\b(?:test|fixture|regression|edge cases)\b/i, /test|normal, error|checks|verify|fixture/],
    [/\b(?:copy|claims|links|tone|draft)\b/i, /claim|draft|read aloud|link/],
  ];
  return contract.qualityBar.filter((quality) => !evidence.some(([requestPattern, checkPattern]) =>
    requestPattern.test(quality) && checkPattern.test(checks)) &&
    !request.features.some((feature) => quality.toLowerCase().includes(feature.replaceAll('-', ' '))));
}

function deliverableCheck(candidate, request) {
  const d = new Set([request.kind, ...(candidate.rawDeliverables || []), ...(candidate.deliverables || [])]);
  const fmtNote = request.formats.length ? ' Confirm output matches ' + request.formats.join(', ') + ' format.' : '';
  if (d.has('debugging') || d.has('memory-leak-debugging')) {
    return 'Capture a failing reproduction or give the exact reason it is unavailable, inspect traces or heap retainers, and show the original failure passes without regressions.' + fmtNote;
  }
  if (d.has('code-review')) {
    return 'Give actionable findings with evidence and scope; state which checks ran without altering source implementation.' + fmtNote;
  }
  if (d.has('security-audit')) {
    return 'Trace input, auth, and secret checks to concrete files, give actionable findings with scope, and flag unverified checks.' + fmtNote;
  }
  if (d.has('performance-optimization')) {
    return 'Measure and compare before and after under the same conditions (latency, throughput, or LCP) and check for regressions.' + fmtNote;
  }
  if (d.has('browser-testing')) {
    return 'Run the browser checks, report observed assertions, and distinguish automated coverage from manual and environment limits.' + fmtNote;
  }
  if (d.has('tdd') || d.has('testing')) {
    return 'Run affected tests on normal and error edge cases, verify fixtures, and record the pass/fail result before completion.' + fmtNote;
  }
  if (d.has('accessibility-audit')) {
    return 'Inspect keyboard navigation, visible focus, accessible names, screen-reader labels, contrast ratios, and narrow layouts, returning findings with scope.' + fmtNote;
  }
  if (d.has('web-design') || d.has('web-redesign') || d.has('ui-design') || d.has('component-design') || d.has('ui-animation') || d.has('wireframe') || d.has('design-system')) {
    return 'Inspect typography, visual hierarchy, contrast ratios, keyboard navigation, visible focus, reduced motion, and responsive phone and desktop layouts.' + fmtNote;
  }
  if (d.has('poster-design') || d.has('print-design') || d.has('static-graphic') || d.has('brand-identity') || d.has('visual-mockup') || d.has('ad-creative')) {
    return 'Open the exported artwork at its intended size and check typography, visual hierarchy, legibility, cropping, bleed/margins, contrast, and delivery dimensions.' + fmtNote;
  }
  if (d.has('video-edit') || d.has('video-transcode') || d.has('video-captions') || d.has('audio-cleanup') || d.has('color-grade')) {
    return 'Play the export and check exact length, duration, cut points, frame and audio sync, frame rate, aspect ratio, codec, container streams, resolution, export dimensions, bitrate, crop/overlay alignment, orientation/rotation, subtitle timestamps and legibility, fade/transition seams, keyframe boundaries, trim start/end times, GIF palette/loop, stream copy/re-encoding status, sample rate, LUFS/true peak loudness targets without filtering artifacts, and lossless source comparison.' + fmtNote;
  }
  if (d.has('motion-video') || d.has('3d-scene') || d.has('generative-art')) {
    return 'Render the first, middle, and last frames (or repeat a seed/parameter check) and inspect final export timing, FPS, frame count, text/audio sync, and camera framing.' + fmtNote;
  }
  if (d.has('social-copy') || d.has('linkedin-post') || d.has('x-thread') || d.has('instagram-copy') || d.has('newsletter') || d.has('editorial-writing') || d.has('cold-email') || d.has('linkedin-profile') || d.has('internal-comms') || d.has('email-marketing')) {
    return 'Check factual claims against source notes, verify links, subject/CTA clarity, and formatting, and read the draft aloud for tone and continuity.' + fmtNote;
  }
  if (d.has('documentation') || d.has('adr') || d.has('domain-modeling') || d.has('architecture-design') || d.has('architecture-diagram')) {
    return 'Verify commands, examples, paths, claims, callers, consequences, and migration notes against the current project.' + fmtNote;
  }
  if (d.has('database-schema') || d.has('openapi-spec') || d.has('api-integration') || d.has('prisma-setup') || d.has('dbt-modeling') || d.has('dbt-testing') || d.has('dbt-troubleshooting') || d.has('data-analysis') || d.has('data-engineering') || d.has('data-visualization')) {
    return 'Tie each public contract, schema, or model change to a contract example, failure/rejected cases, row-count/grain reconciliation, and migration or rollback impact.' + fmtNote;
  }
  if (d.has('deploy') || d.has('release-plan') || d.has('rollback-runbook') || d.has('release-review') || d.has('infrastructure-ops') || d.has('ci-cd') || d.has('container-build') || d.has('observability') || d.has('git-worktree') || d.has('pre-commit')) {
    return 'Verify preview/staging or build artifact checks, smoke checks, health signals/telemetry, security boundaries, and rollback trigger; confirm whether changes applied.' + fmtNote;
  }
  if (d.has('mobile-app')) {
    return 'Confirm main user flows and platform-specific constraints; run checks and exercise the affected flow on a supported simulator or device.' + fmtNote;
  }
  return 'Run tests on normal and error edge cases, verify fixtures, build/lint checks, and rollback or boundary conditions before completion.' + fmtNote;
}

const cloudTools = new Set(['apify', 'firecrawl', 'vercel', 'netlify', 'supabase', 'neon', 'bigquery', 'dbt-cloud',
  'elevenlabs', 'runway', 'heygen', 'synthesia', 'sora', 'salesforce', 'sap']);

// Constraint checks shared by curated matches and hybrid retrieval candidates.
// Returns a rejection reason, or null when the candidate respects the project constraints.
function constraintRejection(candidate, contract) {
  const textBlob = [candidate.id, candidate.title, candidate.description].filter(Boolean).join(' ');
  if (/\b(?:no ad spend|zero (?:ad )?budget|organic only|without paid ads)\b/i.test(contract.task) &&
      /\b(?:paid[- ]ads?|paid media|ppc|ad spend)\b/i.test(textBlob)) {
    return 'The request rules out paid advertising.';
  }
  if (candidate.federated && !/[^\x00-\x7F]/.test(contract.task) &&
      ((candidate.language && candidate.language !== 'en') || /[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(textBlob))) {
    return 'Skill instructions are not in English.';
  }
  if ((contract.constraints.includes('no-auto-publishing') || contract.constraints.includes('no-deployment')) &&
      ((candidate.rawDeliverables || []).includes('social-publishing') ||
        /\b(?:autopost\w*|auto[- ]?publish\w*|publora|schedule\s+posts?|direct(?:ly)?\s+publish)\b/i.test(textBlob))) {
    return 'Skill focuses on automated publishing rather than draft copy.';
  }
  if (contract.constraints.includes('no-contact-lookup') &&
      /\b(?:prospecting|send[- ]list|contact lookup|enrich[- ]lead|find[- ]leads)\b/i.test(textBlob)) {
    return 'Skill covers contact or prospect operations excluded by constraints.';
  }
  if (contract.constraints.includes('no-cloud') &&
      ((candidate.tools || []).some((t) => cloudTools.has(t)) ||
        (candidate.federated && /\b(?:cloud api|hosted service|upload to|apify|firecrawl|elevenlabs|openai api|bigquery|vercel|netlify)\b/i.test(textBlob)))) {
    return 'Skill relies on hosted cloud or network services excluded by constraints.';
  }
  const forbidden = (candidate.tools || []).filter((tool) => contract.forbiddenTools.includes(tool));
  if (forbidden.length && (candidate.stages || candidate.federated)) return 'Requires an excluded tool: ' + forbidden.join(', ') + '.';
  return null;
}

const scopeText = (contract) => [contract.task, ...contract.tools, ...contract.project.stack].join(' ');
function evaluate(match, request, contract) {
  const { candidate, declared } = match;
  const soft = [];
  const reject = (reason) => ({ match, rejected: reason, gaps: [], stages: [] });
  if (!declared) return reject('Deliverable type is not documented.');
  if (disabled(candidate, contract)) return reject('The requested work conflicts with the project constraints.');
  const rejection = constraintRejection(candidate, contract);
  if (rejection) return reject(rejection);
  const textBlob = [candidate.id, candidate.title, candidate.description].filter(Boolean).join(' ');
  const offeredTools = candidate.tools || [];
  const markerMatch = (value, marker) => {
    const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const norm = clean(value);
    const needle = clean(marker);
    return Boolean(needle) && (' ' + norm + ' ').includes(' ' + needle + ' ');
  };
  if (contract.forbiddenTools.some((m) => markerMatch(candidate.id, m) || markerMatch(candidate.workflow, m))) {
    return reject('Candidate matches an excluded tool or approach.');
  }
  if (contract.constraints.includes('no-implementation') && candidate.curatedSkill &&
      /^curated:(?:engineering-ops\/implement|engineering-ops\/incremental-implementation|engineering-ops\/tdd|frontend\/web-artifacts-builder|frontend\/frontend-ui-engineering|backend-api\/prisma-orm-setup|backend-api\/prisma-client-api|planning\/prototype|planning\/greenfield)/.test(candidate.id)) {
    return reject('Skill involves source implementation excluded by constraints.');
  }
  if ((candidate.curatedSkill && outOfScope(candidate.id, scopeText(contract))) ||
      (candidate.federated && outOfPublisherScope(candidate.id, scopeText(contract), candidate.description))) {
    return reject('Skill is scoped to a stack or field the brief does not name.');
  }
  if (candidate.federated) {
    const blockedProp = request.tools.filter((t) => proprietaryDesktopTools.has(t));
    if (blockedProp.length) {
      return reject('No verified kit for proprietary desktop tool: ' + blockedProp.join(', ') + '.');
    }
    if (/\b(?:canva pro|figma pro|capcut pro|midjourney)\b/i.test(contract.task)) {
      return reject('No verified kit for paid tier feature.');
    }
    const offeredProp = offeredTools.filter((t) => proprietaryDesktopTools.has(t) && !request.tools.includes(t));
    if (offeredProp.length) {
      return reject('Skill depends on unrequested proprietary software: ' + offeredProp.join(', ') + '.');
    }
    for (const [vendorPattern, vendorCue] of [
      [/^federated\/microsoft\/azure-skills\/|\/azure-/, /\bazure\b/i],
      [/^federated\/google\/skills\/agent-platform/, /\b(?:agent\s*platform|vertex\s*ai|google cloud|gcp)\b/i],
      [/^federated\/qdrant\//, /\bqdrant\b/i],
      [/^federated\/nvidia\/skills\/tao-/, /\b(?:nvidia|tao)\b/i],
      [/^federated\/apify\//, /\bapify\b/i],
      [/^federated\/appeeky\/aso-skills\//, /\b(?:aso|app\s+store|play\s+store|custom\s+product\s+page)\b/i],
      [/^federated\/scrapecreators\//, /\bscrapecreators\b/i],
      [/^federated\/lambdatest\//, /\blambdatest\b/i],
      [/^federated\/kajisho5\/ffmpeg-skill\//, /\b(?:ffmpeg|video|audio|media)\b/i],
      [/^federated\/johnnyfekete\/resolve-video-skills\//, /\b(?:davinci|resolve)\b/i],
      [/^federated\/o11y-dev\/opentelemetry-skill\//, /\b(?:opentelemetry|otel|observability|tracing|telemetry|metrics)\b/i],
      [/^federated\/saizul\/security-audit-skills\/secrets-scan/, /\b(?:secret|secrets|credential|leak|security)\b/i],
    ]) {
      if (vendorPattern.test(candidate.id) && !vendorCue.test(contract.task)) {
        return reject('Skill is scoped to a vendor or workflow not requested.');
      }
    }
    for (const fw of ['flutter', 'swiftui', 'expo', 'react-native', 'angular', 'vue', 'svelte', 'astro', 'wordpress', 'shopify', 'canva', 'capcut',
                      'terraform', 'kubernetes', 'helm', 'ansible', 'pulumi', 'github-actions', 'docker']) {
      if (offeredTools.includes(fw) && !request.tools.includes(fw) && !contract.project.stack.includes(fw) &&
          !new RegExp('\\b' + fw.replace('-', '[- ]?') + '\\b', 'i').test(contract.task)) {
        return reject('Skill targets ' + fw + ', which was not requested.');
      }
    }
    if (/^federated\/angular\//.test(candidate.id) && !request.tools.includes('angular') &&
        !contract.project.stack.includes('angular') && !/\bangular\b/i.test(contract.task)) {
      return reject('Skill targets Angular, which was not requested.');
    }
    if (/^federated\/laplacianai\/manimvox\//.test(candidate.id) && !request.tools.includes('manim') &&
        !['motion-video', 'video-captions'].includes(request.kind) && !/\bmanim\b/i.test(contract.task)) {
      return reject('Manim video synthesis skill does not match static document or web site request.');
    }
    if (candidate.id.includes('prismatica') && request.tools.includes('prisma')) {
      return reject('Scientific plotting library does not provide Prisma ORM.');
    }
    if (/^federated\/grady10086\/prismatica\//.test(candidate.id) &&
        !/\b(?:matplotlib|python|scientific|manuscript|journal|paper)\b/i.test(request.text) &&
        /\b(?:interactive|browser|js|javascript|html|react|d3|dashboard|vanilla)\b/i.test(request.text)) {
      return reject('Static Python Matplotlib scientific figure skill does not produce interactive browser charts.');
    }
    const textForForbidden = String(candidate.title || '') + ' ' + String(candidate.description || '');
    const forbiddenMentioned = contract.forbiddenTools.filter((ft) =>
      ['tailwindcss', 'react', 'nextjs', 'motion', 'd3', 'typescript', 'ffmpeg', 'remotion', 'figma', 'canva',
       'wordpress', 'shopify', 'docker', 'kubernetes', 'terraform', 'helm', 'playwright', 'vitest', 'jest', 'pytest'].includes(ft) &&
      new RegExp('(?<!\\bno\\s)(?<!\\bwithout\\s)(?<!\\bavoid\\s)\\b' + ft.replace('-', '[- ]?') + '\\b', 'i').test(textForForbidden));
    if (forbiddenMentioned.length) {
      return reject('Federated skill references an excluded tool: ' + forbiddenMentioned.join(', ') + '.');
    }
    if (request.kind === 'release-plan' && (candidate.domain === 'scraping-leads' || (candidate.rawDeliverables || []).includes('cold-email'))) {
      return reject('Outbound sales campaign ops is not a software release readiness workflow.');
    }
    if ((request.kind === 'database-schema' || request.kind === 'api') && ['media', 'ui-ux', 'social-media', 'scraping-leads'].includes(candidate.domain)) {
      return reject('Skill domain does not cover backend database schemas or APIs.');
    }
    if ((request.kind === 'accessibility-audit' || request.kind === 'accessibility-review' || request.kind === 'ui-review') &&
        (['media', 'scraping-leads', 'social-media'].includes(candidate.domain) ||
         /(?:newsletter|brand-systems|social-media-skills)/.test(candidate.id))) {
      return reject('Skill domain does not cover web accessibility audits.');
    }
    if (request.kind === 'newsletter' && /\/motion-graphics-skills\//.test(candidate.id) &&
        !/\b(?:video|animation|motion|chart|reel)\b/i.test(request.text)) {
      return reject('Motion graphics video skill does not produce written newsletter drafts.');
    }
    if (['static-graphic', 'print-design', 'poster-design'].includes(request.kind) &&
        (/\/bb-video\//.test(candidate.id) || /\/flue\/adobe/.test(candidate.id))) {
      return reject('Video or proprietary Adobe suite skill does not fit print graphic task.');
    }
    if (candidate.stage === 'review' && (candidate.rawDeliverables || []).includes('infrastructure-ops') &&
        !/\b(?:review|audit|inspect|lint|validate|check|assess|critique|diagnose|troubleshoot)\b/i.test(request.text)) {
      return reject('Read-only review skill does not cover authoring or deploying infrastructure.');
    }
  }
  if (request.features.some((f) => ['multicam', 'transcription', 'advanced-video'].includes(f)) &&
      (request.tools.includes('ffmpeg') || ['video-export', 'video-edit', 'captions', 'media-transcription'].includes(request.kind))) {
    return reject('Requested video capability (' + request.features.join(', ') + ') is not supported by available verified kits.');
  }
  if ((candidate.id === 'curated:ui-ux/brand-guidelines' || candidate.id === 'curated:ui-ux/anthropic-design' ||
       candidate.id === 'federated/anthropics/skills/brand-guidelines') &&
      request.kind === 'brand-guide' && !/\banthropic\b/i.test(contract.task)) {
    return reject('Skill specifies Anthropic corporate brand colors rather than general brand identity authoring.');
  }
  if (candidate.federated && request.kind === 'social-copy' &&
      !/\b(?:video|reel|shorts?|tiktok|youtube)\b/i.test(request.text) &&
      (offeredTools.includes('ffmpeg') || offeredTools.includes('remotion') || (candidate.rawDeliverables || []).includes('video-edit'))) {
    return reject('Skill targets video/shorts production rather than social copy.');
  }
  if (candidate.requiresTool?.length && !hasIntersection(candidate.requiresTool, [...request.tools, ...contract.project.stack])) {
    return reject('Requires an explicitly selected tool or compatible project stack.');
  }
  if (request.tools.some((tool) => contract.forbiddenTools.includes(tool))) return reject('A required tool is also excluded.');
  const budgetConflict = unique([...request.tools, ...(candidate.requiredTools || [])]).filter((tool) => !toolAllowedByBudget(tool, contract));
  if (budgetConflict.length) return reject('Required tool violates the requested budget: ' + budgetConflict.join(', ') + '.');
  const hasDomainTool = offeredTools.some((t) => request.tools.includes(t) && !runtimeStacks.has(t));
  const generalResourceWorkflows = new Set(['plan', 'documentation', 'architecture', 'code-review', 'feature', 'debug', 'performance', 'tests', 'release-plan', 'ci-cd', 'docker-build', 'container-build', 'infrastructure-ops', 'observability', 'git-hooks', 'git-hooks-claude', 'prisma-setup', 'prisma-client', 'neon-postgres']);
  const canAutoAttachResource = (tool) => (!candidate.federated || (hasDomainTool && tool === 'docker')) &&
    (generalResourceWorkflows.has(request.kind) || generalResourceWorkflows.has(candidate.kind)) &&
    autoAttachTools.has(tool) &&
    (toolResources[tool] || []).some((id) => resourceAllowed(id, contract));
  const unsupportedTools = request.tools.filter((tool) => !offeredTools.includes(tool) &&
    !(candidate.stackCompatible && genericStacks.has(tool)) &&
    !(candidate.federated && hasDomainTool && runtimeStacks.has(tool)) &&
    !canAutoAttachResource(tool));
  if (unsupportedTools.length) {
    return reject('Requires different tooling. Missing: ' + unsupportedTools.join(', ') + '.');
  }
  const candFormats = candidate.formats || [];
  const softFormatEligible = (candidate.federated || candidate.curatedSkill) && candFormats.length === 0;
  const missingFormats = request.formats.filter((item) => !candFormats.includes(item) &&
    !(genericFormats.has(item) && (softFormatEligible || candidate.curatedSkill || (candidate.federated && !candFormats.some((f) => ['svg', 'pdf', 'png', 'mp4'].includes(f))))) &&
    !(candidate.federated && candFormats.length === 0 && openDeliverableFormats.has(item) && !proprietaryFormats.has(item)) &&
    !(item === 'csv' && candidate.federated && (candidate.rawDeliverables || []).includes('data-analysis') && offeredTools.includes('duckdb')));
  if (missingFormats.length) {
    return reject('Missing output format: ' + missingFormats.join(', ') + '.');
  }
  if (candidate.federated && request.tools.includes('lottie') &&
      (candidate.rawDeliverables || []).includes('brand-identity') &&
      !(candidate.formats || []).some((f) => ['lottie-json', 'json'].includes(f)) &&
      !/\b(?:logo|brand)\b/i.test(request.text)) {
    return reject('Brand logo SVG animation does not provide general UI Lottie JSON authoring.');
  }
  const missingFeatures = request.features.filter((item) => !(candidate.features || []).includes(item));
  if (missingFeatures.length) soft.push('Missing support for ' + missingFeatures.join(', ') + '.');
  if (candidate.incomplete) soft.push(candidate.incomplete);

  let stageRefs;
  if (candidate.federated) {
    const fedPaidTool = (candidate.tools || []).some((tool) => toolsExcludedByBudget[contract.budget]?.has(tool));
    const textRequiresPaid = /\b(?:requires?\s+(?:a\s+)?(?:paid|pro|subscription|api key)|figma pro|canva pro|elevenlabs|runway|heygen|synthesia|after effects|premiere|photoshop|illustrator|indesign|davinci resolve studio)\b/i.test(textBlob);
    if (contract.budget !== 'any' && (candidate.pricing === 'paid' || fedPaidTool || textRequiresPaid || !isPermissive(candidate.license))) {
      return reject('Federated entry does not establish the required tool budget.');
    }
    const fedResources = unique(request.tools.flatMap((tool) => toolResources[tool] || []))
      .filter((id) => resourceAllowed(id, contract));
    stageRefs = [{
      id: candidate.stage || 'build', role: candidate.stage || 'build',
      check: deliverableCheck(candidate, request),
      when: whenByRole[candidate.stage] || whenByRole.build,
      federatedSkills: [{ id: candidate.id, reason: terse(candidate.description), license: candidate.license }],
      resourceIds: fedResources,
    }];
  } else {
    stageRefs = getLocalStages(candidate, contract).map((stageEntry) => candidate.curatedSkill
      ? { ...stageEntry, check: deliverableCheck(candidate, request) }
      : stageEntry);
  }

  const stages = [];
  for (const entry of stageRefs) {
    if (!candidate.federated && contract.stage && entry.role !== contract.stage) continue;
    if (contract.constraints.includes('no-implementation') && entry.capability === 'implementation') continue;
    if (contract.forbiddenTools.some((m) => markerMatch(entry.id, m))) continue;
    let skillRefs = entry.federatedSkills || (entry.skillIds || []).filter((id) => skillAllowed(id, contract) && !outOfScope(id, scopeText(contract)) && !contract.forbiddenTools.some((m) => markerMatch(id, m)))
      .map((id) => baseSkill(id, entry.reasons?.[id] && !reasons[stageName(entry.id)] ? entry.reasons[id] : reasons[stageName(entry.id)])).filter(Boolean);
    let resourceRefs = (entry.resourceIds || []).filter((id) => resourceAllowed(id, contract) && !contract.forbiddenTools.some((m) => markerMatch(id, m))).map(baseResource).filter(Boolean);
    let check = entry.check;
    if (request.kind === 'sql-optimization' && /\b(?:write|generate|create|give me|build)\b.{0,35}\bsql quer/i.test(contract.task) &&
        !/\b(?:slow|optimi[sz]\w*|index|explain plan|latency)\b/i.test(contract.task)) {
      check = 'Confirm the schema, dialect and result columns. Test the SQL on sample rows, including nulls and duplicates.';
      if (/\b(?:top|highest|lowest|most|least)\b/i.test(contract.task)) {
        check = 'Confirm SQL tables and keys. Group by the requested entity, aggregate the metric, sort in the requested direction and limit rows. Check ties.';
      }
    }
    if ((candidate.kind === 'web-site' || candidate.kind === 'web-redesign' || candidate.kind === 'ui-design') &&
        entry.role === 'design' && contract.topics.includes('motion') && skillAllowed('ui-ux/animate', contract) &&
        !/\b(?:no|without|avoid|disable) (?:any )?(?:animations?|motion)\b/i.test(contract.task) &&
        !skillRefs.some(({ id }) => id === 'ui-ux/framer-motion-animator') && !contract.constraints.includes('no-implementation')) {
      const animation = baseSkill('ui-ux/animate', 'Set motion intent, timing, and reduced-motion behavior.');
      if (animation) {
        skillRefs = [...skillRefs, animation];
        const web = { typescript: 'TypeScript', javascript: 'JavaScript', html: 'HTML', css: 'CSS' };
        const stack = contract.project.stack.filter(t => Object.hasOwn(web, t)).map(t => web[t]);
        check = (stack.length ? 'Use ' + stack.join(', ') + '. ' : '') +
          'Reuse motion rules across components. Test the layout on narrow screens.';
        if (resourceAllowed('mdn', contract) && !resourceRefs.some(r => r.id === 'motion')) {
          resourceRefs = [baseResource('mdn'), ...resourceRefs.filter(r => r.id !== 'mdn' &&
            (!['lucide', 'refactoring-ui'].includes(r.id) || contract.tools.includes(r.id)))];
        }
      }
    }
    if (candidate.kind === 'ui-design' && entry.role === 'test' && /\b(?:kanban|task board)\b/i.test(contract.task)) {
      check = 'Move a card by keyboard and check that focus follows it.' +
        (contract.topics.includes('motion') ? ' Confirm progress stays clear with reduced motion.' : '');
    }
    if (!skillRefs.length && !resourceRefs.length) continue;
    const prefix = candidate.workflow || request.kind;
    const id = entry.id.includes('/') ? entry.id : prefix + '/' + entry.id;
    stages.push({ id, role: entry.role, when: entry.when, check, skillRefs, resourceRefs });
  }
  if (!stages.length) return reject('No deliverable stage passes the tool, budget, stage, and license checks.');
  if (request.formats.length || request.tools.length) {
    const checkBlob = stages.map((s) => s.check).join(' ').toLowerCase();
    const missingFmtText = request.formats.filter((fmt) => !checkBlob.includes(fmt.replace(/-/g, ' ')) && !checkBlob.includes(fmt));
    const missingToolText = request.tools.filter((t) => !checkBlob.includes(t.replace(/-/g, ' ')) && !checkBlob.includes(t));
    const targetStage = stages.at(-1);
    if (missingFmtText.length) {
      targetStage.check = targetStage.check + ' Confirm output meets the requested ' + missingFmtText.join(', ') + ' format.';
    }
    if (missingToolText.length) {
      targetStage.check = targetStage.check + ' Verify ' + missingToolText.join(', ') + ' behavior and constraints.';
    }
  }
  if (!candidate.federated && request.tools.length) {
    const primaryStage = stages.find((s) => ['build', 'design', 'test', 'review'].includes(s.role)) || stages[0];
    const presentRes = new Set(stages.flatMap(({ resourceRefs }) => resourceRefs.map(({ id }) => id)));
    const presentSkills = stages.flatMap(({ skillRefs }) => skillRefs.map(({ id }) => id));
    for (const tool of request.tools) {
      if (!autoAttachTools.has(tool)) continue;
      if (presentSkills.some((id) => (skillTools.get(id) || []).includes(tool))) continue;
      if ((toolResources[tool] || []).some((id) => presentRes.has(id))) continue;
      for (const resId of toolResources[tool] || []) {
        if (!resourceAllowed(resId, contract)) continue;
        const ref = baseResource(resId);
        if (ref) {
          primaryStage.resourceRefs = [...primaryStage.resourceRefs, ref];
          presentRes.add(resId);
          break;
        }
      }
    }
  }
  const stageSkillIds = stages.flatMap(({ skillRefs }) => skillRefs.map(({ id }) => id));
  const stageResourceIds = stages.flatMap(({ resourceRefs }) => resourceRefs.map(({ id }) => id));
  if (candidate.kind === 'mobile-app' && request.tools.includes('flutter') &&
      !stageSkillIds.includes('mobile/flutter-architecture')) {
    soft.push('Flutter documentation is available. Verified Flutter architecture guidance is missing.');
  }
  for (const tool of request.tools) {
    if (candidate.federated || !lockToolEvidence(tool)) continue;
    const hasSkillTool = stageSkillIds.some((id) => (skillTools.get(id) || []).includes(tool));
    const hasResTool = (toolResources[tool] || []).some((id) => stageResourceIds.includes(id));
    if (!hasSkillTool && !hasResTool) {
      return reject('No selected item verifies ' + tool + ' support under the requested constraints.');
    }
  }
  const unsupportedQuality = qualityGaps(contract, request, stages);
  if (unsupportedQuality.length) soft.push('No verification for: ' + unsupportedQuality.join(', ') + '.');
  return { match, stages, gaps: unique(soft) };
}

const competingSpecialistTools = new Set([
  'after-effects', 'premiere-pro', 'final-cut-pro', 'davinci-resolve', 'ffmpeg',
  'expo', 'react-native', 'capcut', 'canva', 'illustrator', 'photoshop', 'indesign',
  'blender', 'cinema-4d', 'vercel', 'kubernetes', 'terraform', 'threejs', 'remotion',
  'manim', 'hyperframes', 'lottie', 'youtube', 'tiktok', 'facebook', 'wordpress', 'shopify',
]);

function missingToolProof(option, request) {
  if (!request) return 0;
  const cand = option.match.candidate;
  const skillIds = option.stages.flatMap((s) => s.skillRefs.map(({ id }) => id));
  const resIds = option.stages.flatMap((s) => s.resourceRefs.map(({ id }) => id));
  let missing = 0;
  for (const tool of request.tools) {
    if (runtimeStacks.has(tool)) continue;
    const proven = skillIds.some((id) => (skillTools.get(id) || []).includes(tool)) ||
      (toolResources[tool] || []).some((id) => resIds.includes(id)) ||
      (cand.tools || []).includes(tool);
    if (!proven) missing += 1;
  }
  return missing;
}

const hasStageSkills = (option) => option.stages.some((s) => s.skillRefs.length > 0);

// Process workflows apply to any stack, so a named technology they do not mention is incidental.
const stackAgnosticWorkflows = new Set(['debug', 'review', 'testing', 'performance', 'documentation', 'plan', 'architecture', 'release']);
const shortlistLimit = 5;
const shortlistCoverage = 0.4; // Calibrated on the adversarial tune split.

// READY needs structural evidence. Word overlap alone cannot tell "Stripe billing" from a
// Next.js animation skill, so unclassified matches go to the calling agent as candidates.
function doubt(option, request) {
  if (request.kind === 'unknown') return 'Matched by wording only; the calling agent should choose from the candidates.';
  if (stackAgnosticWorkflows.has(option.match.candidate.workflow) || !hasStageSkills(option)) return null;
  // A documentation link beside an unrelated skill does not cover the technology; a skill must.
  const skillIds = option.stages.flatMap((s) => s.skillRefs.map(({ id }) => id));
  const uncovered = request.tools.filter((tool) => !runtimeStacks.has(tool) &&
    !(option.match.candidate.tools || []).includes(tool) && !skillIds.some((id) => (skillTools.get(id) || []).includes(tool)));
  return uncovered.length ? 'No selected skill covers ' + uncovered.join(', ') + '.' : null;
}

function scoreOption(option, request, contract) {
  const { candidate, lexical, similarity } = option.match;
  const wantedAtlas = new Set([request.kind, ...(routerToAtlas[request.kind] || [])]);
  const rawMatch = (candidate.kind === request.kind ? 3.5 : 0) + ((candidate.rawDeliverables || []).some((d) => wantedAtlas.has(d)) ? 2.5 : 0);
  const exactTools = request.tools.filter((t) => (candidate.tools || []).includes(t)).length * 4.0;
  const exactFormats = request.formats.filter((f) => (candidate.formats || []).includes(f)).length * 2.5;
  const toolSpec = request.tools.length && candidate.tools?.length
    ? 2 / (1 + candidate.tools.length)
    : 0;
  const idSlug = String(candidate.id || '').toLowerCase();
  const toolNameHit = request.tools.filter((t) => idSlug.includes(t)).length * 2.0;
  const desc = String(candidate.description || '');
  const isPublishing = (candidate.rawDeliverables || []).includes('social-publishing') ||
    /\/(?:publora|social-media-ops)(?:\/|$)/.test(idSlug) || /\b(?:write and publish|schedule to)\b/i.test(desc);
  const pubPenalty = isPublishing && !/\b(?:publish|schedule|autopost|operations|ops)\b/i.test(request.text) ? -4.5 : 0;
  const indexPenalty = /(?:conventions-index|-index)$/.test(idSlug) ? -4.5 : 0;
  const noisyIdPenalty = /(?:poster|product-launch|devrel-video|dark-psychology)/.test(idSlug) &&
    !request.tools.some((t) => idSlug.includes(t)) && !['static-graphic', 'motion-video', 'video-export'].includes(request.kind) ? -4.5 : 0;
  const copyOpsPenalty = /(?:metrics-benchmarks|-benchmarks|campaign-ops|marketing-ops|-ops|deliverability|verification|sales-enablement|niche-mapper|analytics-and-reporting|demand-research)$/.test(idSlug) &&
    /\b(?:write|draft|copy|email|post|outreach|caption|thread|sequence)\b/i.test(request.text) && !/\b(?:metrics|benchmark|deliverability|campaign ops|verification|enablement|niche|analytics|operations)\b/i.test(request.text) ? -4.5 : 0;
  const writeBoost = /(?:copywriting|writing-|caption-writer)/.test(idSlug) && /\b(?:write|draft|caption|post|thread)\b/i.test(request.text) ? 2.0 : 0;
  const hasSpecificNeed = request.tools.some((t) => !runtimeStacks.has(t)) || request.formats.some((f) => !genericFormats.has(f));
  const workflowBoost = candidate.curatedSkill || candidate.federated ? 0 : (hasSpecificNeed ? 1.5 : 2.5);
  const anthropicPenalty = /anthropic-/.test(idSlug) && !/\banthropic\b/i.test(request.text) ? -4.0 : 0;
  const allowedExtra = new Set([...request.tools, ...(contract?.project?.stack || [])]);
  const unrequestedToolPenalty = (candidate.tools || []).filter((t) =>
    !allowedExtra.has(t) && competingSpecialistTools.has(t)).length * -3.5;
  // A catalog skill that does the kind of work the brief asks for (review, plan, test...) beats one
  // that only shares its stack: "review my Helm chart" wants a reviewer, not a chart scaffolder.
  const asked = Object.keys(activityAsked).find((activity) => activityAsked[activity].test(request.text));
  const activityBoost = candidate.federated && asked && activityOf(candidate.id) === asked ? activityWeight : 0;
  return lexical + 3 * similarity + rawMatch + exactTools + exactFormats + toolNameHit + toolSpec + workflowBoost + pubPenalty + indexPenalty + noisyIdPenalty + copyOpsPenalty + writeBoost + anthropicPenalty + unrequestedToolPenalty + activityBoost;
}
const activityWeight = 3;

function rank(options, request, contract) {
  return options.filter((item) => !item.rejected && item.stages.length)
    .sort((a, b) => a.gaps.length - b.gaps.length ||
      missingToolProof(a, request) - missingToolProof(b, request) ||
      Number(Boolean(a.match.candidate.federated)) - Number(Boolean(b.match.candidate.federated)) ||
      Number(Boolean(a.match.candidate.curatedSkill)) - Number(Boolean(b.match.candidate.curatedSkill)) ||
      (request ? scoreOption(b, request, contract) - scoreOption(a, request, contract) :
        (b.match.lexical + 3 * b.match.similarity) - (a.match.lexical + 3 * a.match.similarity)));
}

function findReference(request, contract) {
  if (request.kind !== 'reference') return [];
  if (request.formats.length || request.tools.some((id) =>
    contract.forbiddenTools.includes(id) || !toolAllowedByBudget(id, contract))) return [];
  const terms = request.text.toLowerCase();
  return resources.filter(({ id, name }) => {
    if (request.tools.length) return request.tools.every((tool) => tool === id || resourceTools.get(id)?.includes(tool));
    const word = name.toLowerCase();
    return request.tools.includes(id) || (word.length >= 4 && new RegExp('(?:^|\\W)' + word.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&') + '(?:$|\\W)').test(terms));
  }).filter(({ id }) => resourceAllowed(id, contract)).slice(0, 1).map((resource) => {
    const candidate = { id: resource.id, title: resource.name, kind: request.kind };
    const ref = baseResource(resource.id);
    return {
      match: { candidate, lexical: 1, similarity: 0, declared: true, terms: [resource.name] },
      stages: [{ id: 'reference/read', when: 'When checking the named tool.', check: 'Confirm the example applies to the project version.',
        skillRefs: [], resourceRefs: [ref] }],
      gaps: [],
    };
  });
}

function combineStages(selections) {
  const stages = new Map();
  for (const entry of selections.flatMap(({ stages }) => stages)) {
    const previous = stages.get(entry.id);
    if (!previous) {
      stages.set(entry.id, { ...entry });
      continue;
    }
    previous.skillRefs = [...new Map([...previous.skillRefs, ...entry.skillRefs].map((skill) => [skill.id, skill])).values()];
    previous.resourceRefs = [...new Map([...previous.resourceRefs, ...entry.resourceRefs].map((resource) => [resource.id, resource])).values()];
  }
  return [...stages.values()];
}

function describeGap(request, contract) {
  const needs = unique([...request.tools, ...request.formats, ...request.features]).filter(Boolean);
  const name = request.kind === 'unknown' ? '"' + terse(request.text, 90) + '"' : request.kind.replaceAll('-', ' ');
  const detail = needs.length ? ' (' + needs.join(', ') + ')' : '';
  const excerpt = request.kind === 'unknown' ? '' : ' for "' + terse(request.text, 70) + '"';
  if (disabled(request, contract)) {
    return 'Requested ' + name + detail + excerpt + ' conflicts with project constraints (' + contract.constraints.join(', ') + ').';
  }
  const excludedTools = request.tools.filter((tool) => contract.forbiddenTools.includes(tool));
  if (excludedTools.length) {
    return 'Required ' + excludedTools.join(', ') + detail + excerpt + ' is excluded by project constraints.';
  }
  const budget = contract.budget === 'any' ? '' : ' under the ' + contract.budget + ' budget';
  // The caller already has the brief. Avoid echoing it twice in MCP, including user-supplied identifiers.
  if (request.kind === 'unknown' && contract.deliverables.length === 1) return 'No verified match' + detail + budget + '.';
  return 'No verified kit for ' + name + detail + budget + excerpt + '.';
}

const outOfScopeTopic = /\b(?:trademarks?|patents?|lawsuits?|legal filings?|contracts?|leases?|tax(?:es| returns?)|medical|diagnosis|prescriptions?|medications?|symptoms?|recipes?|cooking|bak(?:e|ing)|flights?|hotels?|itinerary|vacations?|travel plans?|horoscopes?|astrology|mortgages?|real estate|insurance|loans?|budgeting|personal finance|investing|stocks?|crypto|workouts?|exercise routines?|diet plans?|meal plans?|nutrition|salary negotiation|cover letters?|resumes?|curriculum vitae|job interviews?|weddings?|party planning|gardening|pet care|parenting|guitar|piano|music lessons?|dating)\b/i;
const inScopeWorkCue = /\b(?:code|repo|repository|codebase|app|application|api|endpoint|database|sql|postgres\w*|prisma|drizzle|dbt|duckdb|parquet|csv|react|nextjs|next\.js|typescript|javascript|python|swift|flutter|html|css|tailwind\w*|shadcn|ui|ux|interface|layout|typography|hierarchy|contrast|accessibility|a11y|wcag|wireframe|component|design system|poster|flyer|brand|logo|palette|color|fonts?|svg|pdf|png|theme|styling|video|footage|audio|subtitles?|captions?|srt|vtt|crop|aspect|ffmpeg|remotion|manim|three\.?js|threejs|framer|gsap|lottie|p5\.?js|animation|motion|spring|hover|transition|gesture|docker|kubernetes|terraform|ci\/cd|github actions?|release|rollback|telemetry|observability|playwright|tests?|testing|vitest|jest|pytest|debug|refactor|review|pr|pull request|readme|docs|documentation|changelog|release notes|newsletter|linkedin|instagram|x|twitter|email|article|blog|copy|seo|mcp server|git worktree|pre[- ]commit)\b/i;

// Nouns that make a plan software work: a plan for these is a spec and tasks, which the planning workflow covers.
const softwareWorkCue = /\b(?:code|codebase|repo(?:sitory)?|app|apps|in-app|api|apis|endpoints?|sdk|library|module|feature|features|services?|microservices?|backend|frontend|database|schema|migration|infrastructure|workload|cluster|pipelines?|deploy\w*|release|rollout|implementation|implement|architecture|refactor\w*|integration|sprint|tickets?|backlog|bug|tests?|ci|cd)\b/i;

// The same closeness test the catalog's deduplication uses (lib/federation-refresh.js).
function closeFingerprints(left, right) {
  if (!left || !right) return false;
  let difference = BigInt('0x' + left) ^ BigInt('0x' + right);
  let bits = 0;
  while (difference && bits <= 6) {
    difference &= difference - 1n;
    bits++;
  }
  return bits <= 6;
}
// General-purpose skills by the output form a brief names, the last rung before a question.
const generalPurposeForms = [
  [/\bgoogle (?:sheets?|docs?|slides|drive)\b/i, 'office-productivity/google-workspace-ops'],
  [/\b(?:spreadsheets?|excel|xlsx|csv|workbook)\b/i, 'federated/anthropics/skills/xlsx'],
  [/\b(?:slides?|slide deck|deck|presentation|pptx|powerpoint)\b/i, 'federated/anthropics/skills/pptx'],
  [/\bpdfs?\b/i, 'federated/anthropics/skills/pdf'],
  [/\b(?:word document|docx|memo|letter)\b/i, 'federated/anthropics/skills/docx'],
];
// Exact file formats: the brief names the file, not just the kind of output.
const namedFormats = [
  [/\b(?:powerpoint|pptx)\b/i, 'federated/anthropics/skills/pptx'], [/\b(?:excel|xlsx)\b/i, 'federated/anthropics/skills/xlsx'],
  [/\b(?:word document|word file|docx)\b/i, 'federated/anthropics/skills/docx'], [/\bpdfs?\b/i, 'federated/anthropics/skills/pdf'],
];
const taughtSubject = /\b(?:teach\w*|learn\w*|tutor\w*|course|lessons?|workshop|training|basics)\b/i;
const generalPurposeFor = (task) => unique(generalPurposeForms.filter(([form]) => form.test(task)).map(([, id]) => id)).slice(0, 2);
const fallbackQuestion = 'What output do you need and what will you use it for?';

// The default federated catalog is read once per process; the snapshot only changes on deploy.
let defaultFederated;
const defaultFederatedIndex = () => (defaultFederated ||= (() => {
  const entries = listFederated().map(canonicalFederated).filter(Boolean);
  return { search: indexCandidates(entries), byId: new Map(entries.map((entry) => [entry.id, entry])) };
})());

// Orchestration and session-housekeeping skills are not answers to a task brief.
const metaSkill = (id) => id.startsWith('orchestrator/') || /^agent-tooling\/(?:rename-chat|shell|onboard|new-repo|share|origin|statusline|update-cli-config|update-cursor-settings|loop|automate|babysit)$/.test(id) ||
  /^planning\/(?:requirements-clarification|interview-me|wait-what|retro|triage|goal|autopilot|executing-plans)$/.test(id) ||
  /(?:conventions-index|-index)$/.test(id);
// Orchestration skills are not answers to a task brief, with one exception: a brief that is itself
// about spending fewer tokens on an agent session is exactly what the token-saving skills are for.
const tokenEconomyBrief = /\b(?:(?:reduc\w*|cut|lower|sav(?:e|ing)|trim\w*|shrink\w*|minimi[sz]\w*|optimi[sz]\w*)\b.{0,40}\b(?:tokens?|context (?:window|usage|size))|tokens? (?:usage|budget|cost|costs|consumption|savings?|spend)|context (?:bloat|cost))\b/i;
const tokenEconomySkills = new Set(['orchestrator/caveman', 'orchestrator/caveman-compress', 'orchestrator/headroom',
  'orchestrator/token-budget-advisor', 'orchestrator/prompt-caching-strategy']);
const minHybridCosine = 0.4; // Calibrated on the scorecard tune split.
const kitByteBudget = 2048;
const hybridLimit = 5; // The documented shortlist bound; recall@5 is measured on exactly this many.

// Product names the brief rules out ("without Apify", "do not use Figma"). Only capitalized words
// count, so ordinary phrases such as "without writing code" exclude nothing.
function excludedProducts(task) {
  const names = [];
  const pattern = /\b(?:[Ww]ithout(?: using)?|(?:[Dd]o not|[Dd]on['’]t|[Nn]ever) use|[Aa]void(?: using)?|[Ee]xcept|[Nn]o)\s+([A-Z][A-Za-z0-9.+-]{2,})/g;
  for (const [, name] of String(task).matchAll(pattern)) names.push(name.toLowerCase().replace(/\.js$/, 'js').replace(/[^a-z0-9]/g, ''));
  return names.filter((name) => name.length >= 3);
}

// One short line of retrieval evidence for the calling agent: which brief terms the skill
// matches, and how close its description is in meaning.
function whyCandidate(match) {
  const terms = [...new Set(match.terms)].slice(0, 3);
  const closeness = match.cosine >= 0.6 ? 'close' : match.cosine >= 0.5 ? 'related' : 'loosely related';
  return (terms.length ? 'Matches ' + terms.join(', ') + '; ' : '') + closeness + ' in meaning (' + match.cosine.toFixed(2) + ').';
}

// Retrieve broadly over the whole catalog, then gate. Every result already passed the
// delivery policy and trust scan when the index was built from deliverable entries.
// Filter before ranking: a fallback candidate must not conflict with the brief's platform or ask
// for a different deliverable, and it must say what it covers and what it leaves out.
const platformFamilies = {
  web: ['react', 'nextjs', 'vue', 'angular', 'svelte', 'nuxt', 'remix', 'astro', 'solid', 'qwik', 'gatsby'],
  mobile: ['expo', 'react-native', 'flutter', 'swiftui', 'android', 'kotlin', 'ios'],
  design: ['figma', 'canva', 'sketch', 'penpot', 'framer'],
  commerce: ['shopify', 'woocommerce', 'magento', 'bigcommerce'],
  cloud: ['aws', 'azure', 'gcp'],
};
const platformOf = new Map(Object.entries(platformFamilies).flatMap(([family, names]) => names.map((name) => [name, family])));
const platformAliases = [
  ['nextjs', /\bnext(?:\.js|js| js)\b|\bapp router\b/i], ['react-native', /\breact[- ]native\b/i], ['vue', /\bvue(?:\.js)?\b/i],
  ['angular', /\bangular\b|\bngx\b/i], ['swiftui', /\bswift ?ui\b/i], ['ios', /\b(?:ios|iphone|ipad|app ?store|aso)\b/i],
  ['shopify', /\bshopify\b|\bhydrogen\b/i], ['gcp', /\bgcp\b|\bgoogle cloud\b/i],
];
// Requirement terms a description names in other words ("Google Drive, Docs, Sheets").
const termAliases = [['google-sheets', /\bgoogle\b[^.]{0,40}\bsheets\b/i], ['google-docs', /\bgoogle\b[^.]{0,40}\bdocs\b/i],
  ['google-slides', /\bgoogle\b[^.]{0,40}\bslides\b/i]];
// A skill for the broader platform applies to the narrower one (a React skill fits a Next.js app).
const impliedPlatforms = { nextjs: ['react'], remix: ['react'], gatsby: ['react'], nuxt: ['vue'], expo: ['react-native'] };
function platformsIn(text) {
  const found = new Set();
  for (const word of String(text).toLowerCase().split(/[^a-z0-9]+/)) if (platformOf.has(word)) found.add(word);
  for (const [name, pattern] of platformAliases) if (pattern.test(text)) found.add(name);
  return found;
}
// Activities that make a skill a different deliverable from the one asked for, unless the brief asks for it.
const distinctActivities = [
  ['migration', /^(?:migrat\w*|upgrade\w*)$/, /\b(?:migrat\w*|upgrad\w*|port(?:ing)? (?:from|to)|convert\w* (?:from|to)|move (?:from|to))\b/i],
  ['reporting', /^(?:report\w*|analytics|metrics|sales|revenue|kpis?|refunds?|discount|insights|attribution)$/, /\b(?:report\w*|analytics|metrics|kpis?|sales|revenue|insights|attribution)\b/i],
  ['release', /^(?:deploy\w*|release\w*|publish\w*|launch\w*|shipping)$/, /\b(?:deploy\w*|release\w*|publish\w*|launch\w*|ship(?:ping)?|go live)\b/i],
  ['scraping', /^(?:scrap\w*|crawl\w*)$/, /\b(?:scrap\w*|crawl\w*|extract (?:data|prices|leads))\b/i],
  ['outreach', /^(?:prospect\w*|outreach|leads?|cold)$/, /\b(?:prospect\w*|outreach|leads?|cold (?:email|outreach)|sales pipeline)\b/i],
  ['seo', /^(?:seo|aso)$/, /\b(?:seo|aso|search (?:engine|visibility|ranking)|app store optimi\w*|meta tags?)\b/i],
];
const genericRequirements = new Set(['html', 'css', 'javascript', 'typescript', 'python', 'nodejs', 'markdown', 'plain-text', 'json', 'yaml']);
const requirementTerms = (contract) => unique([...contract.tools, ...contract.project.stack, ...platformsIn(contract.task)])
  .filter((term) => !genericRequirements.has(term));

function mentions(entry, term) {
  if ((entry.tools || []).includes(term)) return true;
  const text = [entry.id, entry.title, entry.description].filter(Boolean).join(' ');
  const alias = [...platformAliases, ...termAliases].find(([name]) => name === term);
  return (alias && alias[1].test(text)) || new RegExp('\\b' + term.replace(/[-]/g, '[- ]?').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text);
}

function candidateConflict(entry, contract, { requireTerms = true } = {}) {
  const briefPlatforms = platformsIn(contract.task);
  for (const tool of [...contract.tools, ...contract.project.stack]) if (platformOf.has(tool)) briefPlatforms.add(tool);
  for (const name of [...briefPlatforms]) for (const implied of impliedPlatforms[name] || []) briefPlatforms.add(implied);
  const idWords = entry.id.toLowerCase().split(/[^a-z0-9]+/);
  let own = platformsIn(entry.id.replace(/^federated\//, '').replace(/[/-]/g, ' '));
  if (!own.size) {
    const toolPlatforms = (entry.tools || []).filter((tool) => platformOf.has(tool));
    if (toolPlatforms.length && new Set(toolPlatforms.map((tool) => platformOf.get(tool))).size === 1) own = new Set(toolPlatforms);
  }
  const families = (set) => new Set([...set].map((name) => platformOf.get(name)));
  const briefFamilies = families(briefPlatforms);
  const ownFamilies = families(own);
  for (const family of ownFamilies) {
    const asked = [...briefPlatforms].filter((name) => platformOf.get(name) === family);
    const offered = [...own].filter((name) => platformOf.get(name) === family);
    if (asked.length && !offered.some((name) => briefPlatforms.has(name))) {
      return 'Built for ' + offered.join(', ') + '; the brief targets ' + asked.join(', ') + '.';
    }
  }
  const webOrMobile = (set) => ['web', 'mobile'].filter((family) => set.has(family));
  const briefSide = webOrMobile(briefFamilies);
  const ownSide = webOrMobile(ownFamilies);
  if (briefSide.length === 1 && ownSide.length === 1 && briefSide[0] !== ownSide[0]) {
    return 'A ' + ownSide[0] + ' skill for a ' + briefSide[0] + ' brief.';
  }
  // A skill's job is in its name and in the verb its description leads with ("Scrape …").
  const leadVerb = String(entry.description || '').trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || '';
  const name = [...entry.id.split('/').at(-1).toLowerCase().split(/[^a-z0-9]+/), leadVerb];
  for (const [activity, nameWord, askedPattern] of distinctActivities) {
    if (!name.some((word) => nameWord.test(word))) continue;
    const asked = askedPattern.test(contract.task) && !(activity === 'release' && contract.constraints.includes('no-deployment'));
    if (!asked) return 'A ' + activity + ' skill; the brief does not ask for ' + activity + '.';
  }
  void idWords;
  // When the brief names concrete requirements, a candidate covering none of them is filler.
  const terms = requirementTerms(contract);
  if (requireTerms && terms.length && !terms.some((term) => mentions(entry, term))) return 'Covers none of ' + terms.join(', ') + '.';
  return null;
}

function disclose(ref, entry, contract) {
  const terms = requirementTerms(contract);
  const covers = terms.filter((term) => mentions(entry, term));
  return { ...ref, role: activityOf(ref.id), covers, missing: terms.filter((term) => !covers.includes(term)) };
}

function hybridCandidates(contract, { federated = defaultFederatedIndex().byId } = {}) {
  const query = [contract.task, ...contract.project.stack, ...contract.topics].filter(Boolean).join(' ');
  if (!query.trim()) return [];
  const excluded = [...contract.forbiddenTools.map((tool) => tool.toLowerCase()), ...excludedProducts(contract.task)];
  const blocked = (id) => excluded.some((name) => id.toLowerCase().split(/[/-]/).includes(name) || id.toLowerCase().includes(name + '-')) ||
    (contract.constraints.includes('no-deployment') && /deploy|shipping-and-launch/.test(id)) ||
    (contract.constraints.includes('no-implementation') && /(?:^|\/)(?:implement|implement-spec|incremental-implementation)$/.test(id));
  const results = [];
  // Federated results are limited to the catalog the caller supplied (by default, the snapshot).
  const tokenBrief = tokenEconomyBrief.test(contract.task);
  const filter = (doc) => (!metaSkill(doc.id) || (tokenBrief && tokenEconomySkills.has(doc.id))) &&
    (doc.origin !== 'federated' || federated.has(doc.id));
  let matches = hybridSearch(query, { limit: 40, filter });
  if (tokenBrief) {
    // The token-saving skills lead for a brief about token cost (at most three), the rest follow in rank order.
    const lead = matches.filter(({ id }) => tokenEconomySkills.has(id)).slice(0, 3);
    matches = [...lead, ...matches.filter((match) => !lead.includes(match))];
  }
  const event = require('./activity').current();
  const rejections = {};
  function reject(reason) {
    rejections[reason] = (rejections[reason] || 0) + 1;
  }
  if (event?.tool === 'find_kit') {
    event.retrieved = matches.length;
    event.rejected = rejections;
  }
  for (const match of matches) {
    const tokenSkill = tokenBrief && tokenEconomySkills.has(match.id);
    if (match.cosine < minHybridCosine && !tokenSkill) { reject('low_similarity'); continue; }
    if (blocked(match.id)) { reject('excluded'); continue; }
    if (outOfScope(match.id, scopeText(contract)) || outOfPublisherScope(match.id, scopeText(contract), match.doc.description)) {
      reject('outside_scope');
      continue;
    }
    const candidate = match.doc.origin === 'federated' ? federated.get(match.id) :
      { id: match.id, title: match.doc.title, description: match.doc.description, tools: skillTools.get(match.id) || [] };
    if (!candidate) { reject('unavailable'); continue; }
    if (constraintRejection(candidate, contract)) { reject('constraint'); continue; }
    const conflict = candidateConflict(candidate, contract);
    if (conflict) {
      reject(/Built for|skill for a/.test(conflict) ? 'platform' : 'task_mismatch');
      continue;
    }
    results.push(disclose({ id: match.id, reason: terse(match.doc.description), license: match.doc.license, why: whyCandidate(match),
      cosine: match.cosine }, candidate, contract));
    if (results.length === hybridLimit) break;
  }
  return results;
}

// READY needs semantic agreement as well as structural evidence. When a gated catalog skill
// is clearly closer to the brief than every selected skill, the route is reconciled:
//  - if the specialist does the same kind of work as one of the route's stages, it joins that
//    stage, so the curated process stays and gains the domain expertise;
//  - otherwise the route is a different activity from the brief, so READY is withheld and both
//    go to the calling agent as candidates.
const agreementMargin = Number(process.env.KNACKHOUND_AGREEMENT_MARGIN || 0.12); // Calibrated on the tune split.
const augmentFloor = Number(process.env.KNACKHOUND_AUGMENT_FLOOR || 0.5);
const curatedDomainRole = { 'security-bug-bounty': 'review', planning: 'plan', architecture: 'plan', 'ui-ux': 'design', automations: 'test' };
const curatedRole = new Map();
for (const workflow of workflows) {
  for (const stage of workflow.stages) {
    if (stage.skill && !curatedRole.has(stage.skill)) curatedRole.set(stage.skill, roleByStage[stageName(stage.id)] || 'build');
  }
}
function activityOf(id) {
  if (id.startsWith('federated/')) return defaultFederatedIndex().byId.get(id)?.stage || 'build';
  return curatedRole.get(id) || curatedDomainRole[id.split('/')[0]] || 'build';
}
// The kind of work a brief asks for, by stage role. Build is the default and never triggers a withhold.
const activityAsked = {
  review: /\b(?:audit\w*|review\w*|assess\w*|inspect\w*|scan\w*|check (?:for|whether|that|if|our|my|the)|find (?:bugs|issues|problems|risks|vulnerabilit\w*|misconfig\w*|deprecated)|threat[- ]model\w*|harden\w*|is (?:this|my|our|it) .{0,40}(?:safe|secure|ready))\b/i,
  plan: /\b(?:plan|planning|prd|spec|specification|roadmap|strategy|requirements|user stories|tickets|brainstorm\w*)\b/i,
  release: /\b(?:deploy\w*|publish\w*|release|ship|launch\w*|roll ?out|app store|play store)\b/i,
  test: /\b(?:tests?|testing|e2e|end-to-end|coverage|tdd)\b/i,
  design: /\b(?:design|wireframe\w*|mockups?|redesign|layout|visual|theme|brand\w*|deck|slides?|poster|flyer)\b/i,
};
const visualArtifactKinds = new Set(['static-graphic']);
// Within the agreement margin similarity cannot separate two specialists, so the one doing the
// kind of work the brief asks for (review, plan, test...) is taken as the best.
// A skill whose name is a phrase of two or more words in the brief ("release notes") is the artifact asked for.
function namedInBrief(id, text) {
  const name = analyze(id.split('/').at(-1).replace(/-/g, ' '));
  if (name.length < 2) return false;
  const words = analyze(text);
  return words.some((_, start) => name.every((word, offset) => words[start + offset] === word));
}
function reconcile(choice, contract, gated, { explicitRoute = false } = {}) {
  const askedActivity = Object.keys(activityAsked).find((activity) => activityAsked[activity].test(contract.task));
  const named = gated.find((ref) => ref.cosine >= augmentFloor && namedInBrief(ref.id, contract.task));
  const best = named || (askedActivity && gated.find((ref) => activityOf(ref.id) === askedActivity && ref.cosine >= gated[0].cosine - agreementMargin)) || gated[0];
  if (!best) return null;
  const selected = choice.stages.flatMap(({ skillRefs }) => skillRefs.map(({ id }) => id));
  if (!selected.length || selected.includes(best.id)) return null;
  const query = [contract.task, ...contract.project.stack, ...contract.topics].filter(Boolean).join(' ');
  const scores = [...similarities(query, selected).values()];
  const closest = scores.length ? Math.max(...scores) : -1;
  if (best.cosine - closest <= agreementMargin) return null;
  // Process workflows were chosen from the requested activity (debug, review, test, document...),
  // which applies to any stack, so a closer specialist joins them rather than replacing them.
  const processRoute = stackAgnosticWorkflows.has(choice.match.candidate.workflow);
  // For a visual artifact, composing the artwork is the design work: a design specialist joins that stage.
  const activity = activityOf(best.id);
  const visualArtifact = contract.deliverables.some(({ kind }) => visualArtifactKinds.has(kind));
  const stage = choice.stages.find(({ role }) => role === activity || (visualArtifact && activity === 'design' && role === 'build')) ||
    (processRoute ? choice.stages[0] : null);
  if (best.cosine < augmentFloor) return null;
  // A route the caller chose explicitly, or a curated skill matched on its declared deliverable,
  // carries structural evidence that similarity alone does not overturn: it can only gain a specialist.
  if (!stage) {
    // Withhold only when the route does a different kind of work from the one the brief asks for,
    // and the specialist does what the brief asks for.
    const structural = explicitRoute || choice.match.candidate.curatedSkill ||
      (!choice.match.candidate.workflow && !choice.match.candidate.federated);
    if (!structural) {
      const asked = activityAsked[activityOf(best.id)];
      return asked?.test(contract.task) ?
        { withhold: 'A catalog skill (' + best.id + ') matches the brief more closely than the selected route.' } : null;
    }
  }
  // A specialist joins the kit only when it addresses the brief's most specific terms or is named by it.
  if (best !== named && !coversRareTerms(query, best.id, { count: 3 })) return null;
  return { augment: stage || choice.stages[0], lead: best === named,
    ref: { id: best.id, reason: 'Closer specialist for this brief. ' + best.reason, license: best.license } };
}

// Check each selected curated entry once per lookup against the same root used for delivery.
function deliveryCheck(root = require('./catalog-policy').repoRoot, offlineEntry) {
  const checked = new Map();
  return ({ id }) => {
    if (!checked.has(id)) {
      try {
        if (skillById.has(id)) {
          require('./kit-reader').readEntry(root, id);
          checked.set(id, true);
        } else if (offlineEntry && id.startsWith('federated/')) {
          // Match readPinned's local path. Missing pins normally need a GitHub fetch.
          const entry = offlineEntry(id);
          const { readMirror } = require('./federation');
          checked.set(id, Boolean(entry && [entry.checksum, ...entry.licenseEvidence.map(p => p.sha256)]
            .every(hash => entry.mirror?.includes(hash) && readMirror(hash))));
        } else return true;
      } catch {
        checked.set(id, false);
      }
    }
    return checked.get(id);
  };
}

function assemble(input, { federatedCandidates = listFederated, root } = {}) {
  // Route on an English rendering when the brief is Hinglish; the verbatim brief is never replaced.
  const original = typeof input?.task === 'string' ? input.task : '';
  const normalized = normalizeBrief(original);
  const contract = parseIntent(normalized.changed ? { ...input, task: normalized.routing } : input);
  if (!contract.clarification && input?.workflow === undefined && !input?.intent && needsClarification(normalized.routing)) {
    contract.clarification = { question: 'What are you improving, and what outcome do you want?', choices: [], vague: true };
  }
  const ranked = [];
  const exclusions = [];
  const shortlist = [];
  let federatedSearch;
  let gatedHybrid;
  const explicitRoute = input?.workflow !== undefined || Boolean(input?.intent?.actions?.length);
  const topic = everydayTopic(contract, { explicitOutput: Boolean(input?.intent?.deliverables?.length) });
  const direct = topic?.evidence && !explicitRoute && !contract.stage;
  const incidental = !explicitRoute && !input?.intent && !contract.clarification && !direct && incidentalOutput(contract);
  let injectedList;
  const injected = () => (injectedList ||= federatedCandidates(contract).map(canonicalFederated).filter(Boolean));
  const injectedFederated = () => new Map(injected().map((entry) => [entry.id, entry]));
  const getGatedHybrid = () => (gatedHybrid ||= contract.clarification ? [] :
    hybridCandidates(contract, federatedCandidates === listFederated ? undefined : { federated: injectedFederated() }));
  const getFedSearch = () => {
    if (!federatedSearch) {
      federatedSearch = federatedCandidates === listFederated ? defaultFederatedIndex().search : indexCandidates(injected());
    }
    return federatedSearch;
  };
  if (!contract.clarification && !direct && !incidental) {
    for (const request of contract.deliverables) {
      const query = [request.text, ...request.tools, ...request.formats, ...request.features, ...contract.project.stack].join(' ');
      let matches = retrieveLocal(query, request.kind, Infinity).filter(({ declared }) => declared)
        .map((match) => evaluate(match, request, contract));
      matches.push(...findReference(request, contract));
      const localChoice = rank(matches, request, contract)[0];
      const localHasSkill = Boolean(localChoice && hasStageSkills(localChoice));
      const localMissingProof = !localChoice || missingToolProof(localChoice, request) > 0;
      if (!localChoice || localChoice.gaps.length || !localHasSkill || localMissingProof) {
        const remote = getFedSearch()(query, request.kind, Infinity)
          .filter(({ declared }) => declared).map((match) => evaluate(match, request, contract));
        matches = [...matches, ...remote];
      }
      const hasProprietaryBlock = request.tools.some((t) => proprietaryDesktopTools.has(t)) ||
        request.formats.some((f) => proprietaryFormats.has(f));
      if (request.kind === 'unknown' && !rank(matches, request, contract).length && !outOfScopeTopic.test(contract.task) && !hasProprietaryBlock) {
        const hasTechCue = request.tools.length > 0 || contract.project.stack.length > 0;
        const inScopeCue = hasTechCue || inScopeWorkCue.test(contract.task);
        const openLocal = !inScopeCue ? [] : retrieveLocal(query, 'unknown', 6)
          .filter((m) => {
            const minLex = hasTechCue ? (m.candidate.curatedSkill ? 5.0 : 6.2) : (m.candidate.curatedSkill ? 5.5 : 8.5);
            const minSim = hasTechCue ? (m.candidate.curatedSkill ? 0.18 : 0.21) : (m.candidate.curatedSkill ? 0.19 : 0.28);
            return m.lexical >= minLex && m.similarity >= minSim && m.terms.length >= 2 &&
              !m.candidate.incomplete && !(m.candidate.requiresTool?.length);
          })
          .map((m) => evaluate({ ...m, declared: true }, request, contract))
          .filter((opt) => !opt.rejected && opt.gaps.length === 0 && hasStageSkills(opt));
        const openRemote = openLocal.length || !hasTechCue ? [] : getFedSearch()(query, 'unknown', 6)
          .filter((m) => m.lexical >= (hasTechCue ? 7.5 : 8.0) && m.similarity >= (hasTechCue ? 0.22 : 0.24) && m.terms.length >= 2 &&
            !(m.candidate.id.includes('motion-prompt-writer') && !/\b(?:motion|animation|prompt)\b/i.test(contract.task)) &&
            !((m.candidate.rawDeliverables || []).includes('motion-video') && !/\b(?:motion|animation|video|reel|loop|3d|shader)\b/i.test(contract.task)))
          .map((m) => evaluate({ ...m, declared: true }, request, contract))
          .filter((opt) => !opt.rejected && opt.gaps.length === 0 && hasStageSkills(opt));
        matches = [...matches, ...openLocal, ...openRemote];
      }
      const eligible = rank(matches, request, contract);
      const choice = eligible[0];
      if (choice && !choice.match.candidate.federated && !choice.gaps.length &&
          !hasStageSkills(choice) && request.tools.length &&
          !request.tools.some((t) => proprietaryDesktopTools.has(t))) {
        const allowedFed = new Set([...request.tools, ...(contract?.project?.stack || [])]);
        const wantedAtlas = new Set([request.kind, ...(routerToAtlas[request.kind] || [])]);
        const fedHelper = eligible.find((opt) => opt.match.candidate.federated && !opt.gaps.length &&
          hasStageSkills(opt) &&
          (opt.match.candidate.rawDeliverables || []).some((d) => wantedAtlas.has(d)) &&
          !(opt.match.candidate.tools || []).some((t) => !allowedFed.has(t) && competingSpecialistTools.has(t)) &&
          !/(?:publora|dark-psychology|product-launch|devrel-video|venice)/.test(opt.match.candidate.id));
        if (fedHelper) {
          const extraCheck = fedHelper.stages[0].check;
          const mergedCheck = extraCheck && !choice.stages[0].check.includes(extraCheck)
            ? choice.stages[0].check + ' ' + extraCheck
            : choice.stages[0].check;
          choice.stages = [
            { ...choice.stages[0], check: mergedCheck, skillRefs: [...choice.stages[0].skillRefs, ...fedHelper.stages[0].skillRefs] },
            ...choice.stages.slice(1),
          ];
        }
      }
      const reconciled = choice && !doubt(choice, request) ? reconcile(choice, contract, getGatedHybrid(), { explicitRoute }) : null;
      if (reconciled?.augment) {
        reconciled.augment.skillRefs = reconciled.lead ? [reconciled.ref, ...reconciled.augment.skillRefs] :
          [...reconciled.augment.skillRefs, reconciled.ref];
      }
      // Domain first: the planning workflow plans software work (spec, tasks, tickets). On a brief about
      // something else it is not verified for the task unless a specialist from the brief's own domain
      // joined the kit (a Google Ads skill on an ads plan, not a sales call-prep skill on meal prep).
      const specialistDomain = reconciled?.augment &&
        (skillById.get(reconciled.ref.id)?.domain || getFederatedSkill(reconciled.ref.id)?.domain);
      const sameDomainSpecialist = Boolean(specialistDomain) && specialistDomain === extractDomain(contract.task, '', null);
      const offDomainPlan = choice && !explicitRoute && choice.match.candidate.workflow === 'plan' && !sameDomainSpecialist &&
        !softwareWorkCue.test(contract.task) && 'The planning workflow plans software work; this brief is about something else.';
      const withheld = choice && (doubt(choice, request) || reconciled?.withhold || offDomainPlan);
      if (withheld) {
        for (const option of eligible.filter(hasStageSkills)) {
          shortlist.push(...option.stages.flatMap(({ skillRefs }) => skillRefs));
        }
        exclusions.push({ id: choice.match.candidate.id, reason: withheld });
      }
      if (!eligible.length && !hasProprietaryBlock) {
        // Nothing qualified: hand the closest entries to the agent instead of an empty answer.
        const broad = [...retrieveLocal(query, 'unknown', 20), ...getFedSearch()(query, 'unknown', 20)]
          .filter((m) => m.coverage >= shortlistCoverage).sort((a, b) => b.coverage - a.coverage)
          .map((m) => evaluate({ ...m, declared: true }, request, contract))
          .filter((opt) => !opt.rejected && hasStageSkills(opt));
        shortlist.push(...broad.flatMap(({ stages }) => stages.flatMap(({ skillRefs }) => skillRefs)));
      }
      ranked.push(withheld ? [] : eligible);
      for (const option of matches) {
        if (choice === option || !option.match.declared) continue;
        exclusions.push({ id: option.match.candidate.id, reason: option.rejected || option.gaps[0] || 'A more specific or higher-trust match was selected.' });
      }
    }
  }
  const entryFor = (id) => id.startsWith('federated/') ?
    (federatedCandidates === listFederated ? defaultFederatedIndex().byId.get(id) : injectedFederated().get(id)) :
    (skillById.has(id) ? { id, title: skillById.get(id).name, description: skillById.get(id).description, tools: skillTools.get(id) || [] } : null);
  // A specialist for the requested output can outrank a vague topic match. Keep
  // its limits explicit. Never give incidental subject keywords a software plan.
  const localRead = deliveryCheck(root, entryFor);
  const available = contract.constraints.includes('no-cloud') ? localRead : deliveryCheck(root);
  let hints;
  const kind = contract.deliverables[0]?.kind;
  if (topic && !incidental && !explicitRoute && !contract.stage &&
      (kind === topic.outputKind || ['unknown', 'plan', 'article'].includes(kind) || (!ranked[0]?.length && ['spreadsheet', 'presentation'].includes(kind)))) {
    const offline = contract.constraints.includes('no-cloud');
    const id = topic.curated || (topic.skill && 'federated/' + topic.skill);
    const entry = id && entryFor(id);
    const allowed = entry && !(topic.online && offline) && available(entry) && !constraintRejection(entry, contract) &&
      !candidateConflict(entry, contract, { requireTerms: false }) &&
      entry.tools.every(tool => toolAllowedByBudget(tool, contract)) &&
      contract.tools.every(tool => !contract.forbiddenTools.includes(tool) && toolAllowedByBudget(tool, contract));
    if (allowed || topic.resource || !id || offline) {
      hints = allowed ? [disclose({ id, reason: topic.reason || terse(entry.description, 100),
        license: entry.license || skillById.get(id)?.license }, entry, contract)] : [];
      const stages = [topic, topic.second].filter(Boolean).map(part => {
        const resource = part.resource && !offline && resourceAllowed(part.resource, contract) && baseResource(part.resource);
        return { id: part.topic.replaceAll(' ', '-') + (part.evidence ? '/evidence' : '/review'), role: 'review', when: whenByRole.review,
          check: part.evidence && !resource && part.resource ? 'No permitted source. Ask for supporting evidence.' :
            offline && part.topic === 'academic literature search' ? 'Use only supplied sources. Check citations against the text and flag any missing evidence.' : part.check,
          resourceRefs: resource ? [resource] : [], skillRefs: [] };
      });
      const gap = topic.evidence ? (stages[0].resourceRefs.length ? 'Reference only.' : 'Evidence missing.') :
        allowed ? topic.reason || 'Candidate skill only. Verify coverage before use.' :
        'No verified skill for ' + [topic.topic, topic.second?.topic].filter(Boolean).join(' or ') + '.';
      ranked[0] = [{ match: { candidate: { id: topic.topic.replaceAll(' ', '-') }, terms: [], lexical: 0, similarity: 0 },
        stages, gaps: [gap] }];
    }
  }
  const selections = ranked.map(([choice]) => choice);
  const built = buildKit(contract, selections, available);
  if (incidental || (!explicitRoute && !topic && !contract.clarification && built.kit.status === 'no_match' &&
      !input?.intent && evidenceGap(contract))) {
    built.kit.gaps = ['No supporting evidence found.'];
    built.kit.next = 'Check a primary source before answering.';
    require('./activity').diagnostics(contract, exclusions);
    return { contract, available, selected: [], ranked, exclusions, inline: false, skipDiscovery: true, ...built };
  }
  const hybrid = built.kit.status === 'ready' || hints?.length === 0 ? [] : getGatedHybrid().map(({ cosine, ...ref }) => ref);
  const gatedShortlist = shortlist.map((ref) => ({ ref, entry: entryFor(ref.id) }))
    .filter(({ entry }) => entry && !constraintRejection(entry, contract) && !candidateConflict(entry, contract))
    .map(({ ref, entry }) => disclose(ref, entry, contract));
  // Candidates that contain one of the brief's two rarest catalog terms (its most specific asks,
  // "Gradio" in "a Gradio interface for this Python function") are listed first, in their order.
  const pooled = [...new Map([...hybrid, ...gatedShortlist].map((ref) => [ref.id, ref])).values()];
  const briefQuery = [contract.task, ...contract.project.stack, ...contract.topics].filter(Boolean).join(' ');
  // A brief that names an exact file format (PowerPoint, .xlsx, Word, PDF) is asking for the skill that
  // produces that file, so it leads; content specialists (pitch deck, sales deck) follow.
  // "Teach adults Excel basics" names Excel as the subject, not as the file to produce.
  const formatsNamed = taughtSubject.test(contract.task) ? [] : namedFormats.filter(([form]) => form.test(contract.task)).map(([, id]) => id);
  const formatSkills = built.kit.status === 'ready' ? [] : unique(formatsNamed)
    .filter((id) => !pooled.some((ref) => ref.id === id)).map((id) => ({ id, entry: entryFor(id) }))
    .filter(({ entry }) => entry && !constraintRejection(entry, contract) && !candidateConflict(entry, contract, { requireTerms: false }))
    .map(({ id, entry }) => disclose({ id, reason: terse(entry.description || ''), license: entry.license || skillById.get(id)?.license,
      fit: 'file-format' }, entry, contract));
  const named = new Set(formatsNamed);
  const leading = [...formatSkills, ...pooled.filter(({ id }) => named.has(id))];
  const rest = pooled.filter(({ id }) => !named.has(id));
  const specific = rest.filter(({ id }) => coversRareTerms(briefQuery, id));
  // Near-duplicate copies of one skill (SimHash within six bits, as in catalog deduplication) are shown once.
  const shown = [];
  for (const ref of [...leading, ...specific, ...rest.filter((item) => !specific.includes(item))]) {
    const print = entryFor(ref.id)?.fingerprint;
    if (print && shown.some((other) => closeFingerprints(print, entryFor(other.id)?.fingerprint))) continue;
    shown.push(ref);
  }
  // A broad output profile must not erase strong matches for a specific subject.
  const candidates = hints ?? shown.filter(available).slice(0, hybridLimit);
  if (hints?.length) {
    const names = new Set([hints[0].id.split('/').at(-1)]);
    for (const ref of shown) {
      const name = ref.id.split('/').at(-1);
      const related = topic.related?.test(name) || (specific.includes(ref) && topic.match.test(name.replaceAll('-', ' ')));
      if (!related || names.has(name) || !available(ref)) continue;
      names.add(name);
      candidates.push(ref);
      if (candidates.length === 3) break;
    }
  }
  // Fallback ladder: when no catalog skill passed the gates, a general-purpose skill for the output
  // form the brief names is offered, labeled as such, with one clarifying question.
  const bare = !hints && built.kit.status !== 'ready' && !contract.clarification && !built.kit.skills.length && !built.kit.resources.length;
  const fallback = !bare || candidates.length ? [] :
    generalPurposeFor(contract.task).map((id) => ({ id, entry: entryFor(id) })).filter(available)
      // The output form is the requirement here, so only platform and constraint conflicts reject.
      .filter(({ entry }) => entry && !constraintRejection(entry, contract) && !candidateConflict(entry, contract, { requireTerms: false }))
      .map(({ id, entry }) => disclose({ id, reason: terse(entry.description || ''), license: entry.license || skillById.get(id)?.license,
        fit: 'general-purpose' }, entry, contract));
  candidates.push(...fallback);
  if (bare && candidates.length === fallback.length) {
    // No unrelated skill is ever offered: with nothing related in the catalog, the card asks one question.
    const technical = contract.tools.length > 0 || contract.project.stack.length > 0 || softwareWorkCue.test(contract.task);
    // A follow-up, not a clarification: nothing waits on the answer (clarification sets `question`).
    built.kit.followUp = fallback.length ? 'What should it contain, and who is it for?' :
      technical ? 'Which part should come first, and is there an existing codebase or tool it must fit?' : fallbackQuestion;
    built.kit.next = fallback.length ? built.kit.next :
      'No catalog skill covers this task yet. Clarify or proceed without one.';
  }
  if (built.kit.status !== 'ready' && candidates.length) {
    built.kit.candidates = candidates;
    built.kit.next = fallback.length ?
      'General-purpose skills for the output, not verified for this task. Use one if it fits, or answer the question and search again.' :
      'Unverified. Use only a clear fit.';
    // A first response stays under 2 KiB: drop the lowest-ranked candidates, then evidence lines.
    const size = () => Buffer.byteLength(JSON.stringify(built.kit));
    while (size() >= kitByteBudget && built.kit.candidates.length > 1) built.kit.candidates.pop();
    if (size() >= kitByteBudget) built.kit.candidates = built.kit.candidates.map(({ why, ...ref }) => ref);
  }
  if (hints) built.kit.next = topic.evidence && built.kit.resources.length ? 'Cite the source.' : 'Flag unmet requirements.';
  const first = built.kit.skills[0] || built.kit.candidates?.[0];
  if (first?.id.startsWith('federated/') && !localRead(first)) built.kit.requiresNetwork = true;
  if (normalized.changed) built.kit.interpretedAs = terse(normalized.routing, 300);
  require('./activity').diagnostics(contract, exclusions);
  const inline = Boolean(hints && topic?.inline && !topic.second && !contract.qualityBar.length &&
    built.kit.resources.length && built.kit.gaps?.length === 1);
  return { contract, available, selected: selections.filter(Boolean), ranked, exclusions, inline, ...built };
}

function buildKit(contract, selections, available = deliveryCheck()) {
  const motion = contract.clarification ? [] : require('./motion-catalog').motionForTask(contract.task,
    { kinds: contract.deliverables.map(({ kind }) => kind), cssOnly: contract.constraints.includes('css-only') });
  const choices = contract.clarification?.choices.map((id) => ({ id, title: titles.get(id) }));
  const selected = selections.filter(Boolean);
  const covers = contract.clarification ? [] : contract.deliverables.map((request, index) => {
    const choice = selections[index];
    return { kind: request.kind, ...(choice ? { candidate: choice.match.candidate.id } : {}),
      gaps: choice ? choice.gaps : [describeGap(request, contract)] };
  });
  const gaps = covers.flatMap((entry) => entry.gaps);
  for (const [field, label] of [['tools', 'tools'], ['formats', 'formats']]) {
    const unassigned = contract[field].filter((value) => !contract.deliverables.some((item) => item[field].includes(value)));
    if (unassigned.length) gaps.push('No selected deliverable establishes the required ' + label + ': ' + unassigned.join(', ') + '.');
  }
  const incompatible = motion.filter((example) => example.cssOnly === false);
  // The closest example decides: an unrelated CSS-only effect further down does not make the brief covered.
  if (motion[0]?.cssOnly === false) {
    gaps.push('The closest Motion Playbook example (' + incompatible[0].title + ') needs ' + (incompatible[0].requires?.join(', ') || 'JavaScript') +
      '; a CSS-only version is an approximation, not an equivalent.');
  }
  if (contract.omittedDeliverables) gaps.push(contract.omittedDeliverables + ' additional deliverables require a separate brief.');
  if (!contract.deliverables.length && !contract.clarification) gaps.push('A concrete deliverable is needed.');
  if (contract.clarification) gaps.push(contract.clarification.vague ? 'The brief does not say what to change or what result you want.' :
    'The deliverable depends on one unresolved decision.');
  const allStages = combineStages(selected);
  for (const stage of allStages) {
    const usable = stage.skillRefs.filter(available);
    if (usable.length !== stage.skillRefs.length) {
      gaps.push('A required skill for ' + stage.id + ' is unavailable. Use the remaining references only.');
      stage.skillRefs = usable;
    }
  }
  const pickedSkills = [...new Map(allStages.flatMap(({ skillRefs }) => skillRefs.map((skill) => [skill.id, skill]))).values()];
  const pickedResources = [...new Map(allStages.flatMap(({ resourceRefs }) => resourceRefs.map((resource) => [resource.id, resource]))).values()];
  const status = gaps.length ? (allStages.length || contract.clarification ? 'partial' : 'no_match') : 'ready';
  // Distinct outcomes; `status` stays for existing clients.
  const outcome = contract.clarification ? 'needs_info' : status === 'ready' ? 'verified_fit' :
    status === 'partial' ? 'partial_fit' : 'no_verified_fit';
  const roleOf = new Map(allStages.flatMap(({ role, skillRefs }) => skillRefs.map(({ id }) => [id, role])));
  const kit = {
    status,
    outcome,
    workflows: unique(selected.map(({ match }) => match.candidate.workflow).filter(Boolean)),
    constraints: contract.constraints,
    stages: allStages.map(({ id, when, check, skillRefs, resourceRefs }) =>
      ({ id, skills: skillRefs.map((item) => item.id), resources: resourceRefs.map((item) => item.id), check, when })),
    skills: pickedSkills.map((skill) => ({ ...skill, role: roleOf.get(skill.id) || activityOf(skill.id) })),
    resources: pickedResources,
    ...(motion.length ? { motion } : {}),
    ...(contract.clarification ? { question: contract.clarification.question, choices } : {}),
    ...(gaps.length ? { gaps: unique(gaps) } : {}),
    next: status === 'ready' ? 'Load only the references for the applicable stage.' :
      contract.clarification?.vague ? 'Answer the question, then search again with the answer in the brief.' :
      contract.clarification ? 'Reuse the brief with a listed workflow or clarify the deliverable.' :
        'Use verified stages where applicable and find a licensed specialist for the listed gaps.',
  };
  return { kit, covers };
}

function findKit(input, options) {
  return assemble(input, options).kit;
}

const score = (value) => Number(value.toFixed(3));
function explainKit(input, options) {
  const { kit, contract, selected, exclusions, covers } = assemble(input, options);
  return {
    kit, contract,
    retrieval: 'Curated routes from weighted lexical terms and feature-hashed vectors, reconciled with hybrid BM25 and potion-base-8M semantic retrieval over the whole catalog.',
    selected: selected.map(({ match, gaps }) => ({
      id: match.candidate.id, matchedTerms: match.terms, lexicalScore: score(match.lexical),
      vectorSimilarity: score(match.similarity), trust: match.candidate.federated ? 'federated' : 'curated',
      ...(match.candidate.federated ? { trustScore: match.candidate.trustScore, qualityScore: match.candidate.qualityScore } : {}), gaps,
    })),
    excluded: [...new Map(exclusions.map((entry) => [entry.id + entry.reason, entry])).values()],
    coverage: covers,
    packs: personaPacks(contract, kit),
    ...(kit.gaps?.length ? { gapBrief: 'A specialist skill should document the missing deliverable, exact tools and formats, stage entry, prerequisites, and a reproducible acceptance check: ' + kit.gaps.join(' ') } : {}),
  };
}

const githubRoot = 'https://github.com/abrar225/KnackHound/blob/main/';
function defaultSkillUrl(id) {
  return id.startsWith('federated/') ? getFederatedSkill(id)?.upstream.url : githubRoot + 'skills/' + id + '/SKILL.md';
}

function formatKit(kit, skillUrl = defaultSkillUrl) {
  const heading = (kit.workflows || []).map((id) => titles.get(id)).filter(Boolean).join(' → ') || 'Task kit';
  const lines = ['# ' + heading, '', 'Status ' + kit.status.toUpperCase()];
  if (kit.question) lines.push('', kit.question, ...(kit.choices || []).map(({ title, id }) => '- ' + title + ' (' + id + ')'));
  if (kit.followUp) lines.push('', kit.followUp);
  if (kit.constraints?.length) lines.push('', 'Constraints ' + kit.constraints.join(', '));
  for (const skill of kit.skills || []) {
    const href = skillUrl(skill.id);
    lines.push('- ' + (href ? '[' + skill.id + '](' + href + ')' : skill.id) + ' · ' + skill.license + '. ' + skill.reason);
  }
  for (const resource of kit.resources || []) lines.push('- [' + resource.name + '](' + resource.url + ') · ' + resource.pricing + '. ' + resource.why);
  for (const stage of kit.stages || []) {
    lines.push('', '**' + stage.id + '** (' + [...stage.skills, ...stage.resources].join(', ') + ')', stage.when, stage.check);
  }
  if (kit.gaps?.length) lines.push('', 'Gaps', ...kit.gaps.map((gap) => '- ' + gap));
  if (kit.candidates?.length) {
    lines.push('', 'Candidates (read one only if it fits the brief)');
    for (const candidate of kit.candidates) {
      const href = skillUrl(candidate.id);
      lines.push('- ' + (href ? '[' + candidate.id + '](' + href + ')' : candidate.id) + ' · ' + candidate.license + '. ' +
        candidate.reason + (candidate.why ? ' ' + candidate.why : ''));
    }
  }
  return [...lines, '', kit.next].join('\n');
}

module.exports = { assemble, buildKit, findKit, explainKit, formatKit, inputSchema };

// Tools a catalog skill depends on: curated tool records or the federated entry's tools.
function skillToolsFor(id) {
  if (String(id).startsWith('federated/')) return defaultFederatedIndex().byId.get(id)?.tools || getFederatedSkill(id)?.tools || [];
  return skillTools.get(id) || [];
}
module.exports.skillToolsFor = skillToolsFor;

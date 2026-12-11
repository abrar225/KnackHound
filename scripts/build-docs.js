#!/usr/bin/env node

/**
 * build-docs — render the catalog pages from registry/*.json so they cannot
 * drift from what is actually on disk.
 *
 * Outputs:
 *   docs/SKILLS.md
 *   docs/RESOURCES.md
 *   THIRD_PARTY_NOTICES.md
 */

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');

// --check compares every generated file with what is on disk and fails on drift (CI).
const checkOnly = process.argv.includes('--check');
const drift = [];
function emit(relative, content) {
  const target = path.join(repoRoot, relative);
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (current === content) return;
  if (checkOnly) drift.push(relative);
  else fs.writeFileSync(target, content);
}
const read = (name) => JSON.parse(fs.readFileSync(path.join(repoRoot, 'registry', name), 'utf8'));

const skillsFile = read('skills.json');
const domainsFile = read('domains.json');
const resourcesFile = read('resources.json');

const skills = skillsFile.skills;
const domains = domainsFile.domains;
const resources = resourcesFile.resources;
const generated = skillsFile.generatedAt;

const esc = (text) => String(text || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const cell = (text, max = 220) => {
  const clean = esc(text);
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

// --- docs/SKILLS.md --------------------------------------------------------
const byDomain = new Map(domains.map((d) => [d.id, []]));
for (const skill of skills) {
  if (!byDomain.has(skill.domain)) byDomain.set(skill.domain, []);
  byDomain.get(skill.domain).push(skill);
}

const skillLines = [
  '# Skill Catalog',
  '',
  `Generated from \`registry/skills.json\` on ${generated}. Do not edit by hand: run \`npm run build:registry && npm run docs\`.`,
  '',
  `${skills.length} skills across ${domains.length} domains, ${skills.filter((s) => s.featured).length} featured (marked ★).`,
  '',
  '| Domain | Skills | Featured |',
  '| :--- | ---: | ---: |',
  ...domains.map((d) => {
    const group = byDomain.get(d.id) || [];
    return `| [${esc(d.name)}](#${d.id}) \`${d.id}\` | ${group.length} | ${group.filter((s) => s.featured).length} |`;
  }),
  '',
];

for (const domain of domains) {
  const group = byDomain.get(domain.id) || [];
  skillLines.push(`<a id="${domain.id}"></a>`, '', `## ${esc(domain.name)}`, '');
  skillLines.push(`\`${domain.path}\` — ${esc(domain.description)}`, '');
  if (group.length === 0) {
    skillLines.push('_No skills in this domain yet._', '');
    continue;
  }
  skillLines.push('| Skill | Path | License | What it does |');
  skillLines.push('| :--- | :--- | :--- | :--- |');
  for (const skill of group) {
    const mark = skill.featured ? '★ ' : '';
    skillLines.push(
      `| ${mark}**${esc(skill.displayName || skill.name)}** | \`${skill.path}\` | ${esc(skill.license)} | ${cell(skill.description)} |`
    );
  }
  skillLines.push('');
}

fs.mkdirSync(path.join(repoRoot, 'docs'), { recursive: true });
emit('docs/SKILLS.md', `${skillLines.join('\n')}\n`);

// --- docs/RESOURCES.md -----------------------------------------------------
const byCategory = new Map(resourcesFile.categories.map((c) => [c.id, []]));
for (const resource of resources) {
  if (!byCategory.has(resource.category)) byCategory.set(resource.category, []);
  byCategory.get(resource.category).push(resource);
}

const resourceLines = [
  '# Resource Catalog',
  '',
  `Generated from \`registry/resources.json\` on ${generated}. Do not edit by hand: run \`npm run build:registry && npm run docs\`.`,
  '',
  `${resources.length} developer resources across ${resourcesFile.categories.length} categories. These are links and references, not vendored code.`,
  '',
  '| Category | Entries |',
  '| :--- | ---: |',
  ...resourcesFile.categories.map((c) => `| [${esc(c.name)}](#${c.id}) \`${c.id}\` | ${(byCategory.get(c.id) || []).length} |`),
  '',
];

for (const category of resourcesFile.categories) {
  const group = byCategory.get(category.id) || [];
  resourceLines.push(`<a id="${category.id}"></a>`, '', `## ${esc(category.name)}`, '');
  resourceLines.push(`Source file: \`${category.path}\``, '');
  resourceLines.push('| Resource | Type | Pricing | License | Why it matters |');
  resourceLines.push('| :--- | :--- | :--- | :--- | :--- |');
  for (const resource of group) {
    resourceLines.push(
      `| [${esc(resource.name)}](${resource.url}) | ${esc(resource.type || '—')} | ${esc(resource.pricing || '—')} | ${esc(resource.license || '—')} | ${cell(resource.description, 260)} |`
    );
  }
  resourceLines.push('');
}

emit('docs/RESOURCES.md', `${resourceLines.join('\n')}\n`);

// --- THIRD_PARTY_NOTICES.md ------------------------------------------------
const repos = new Map();
for (const skill of skills) {
  if (!skill.upstream) continue;
  const key = skill.upstream.repo;
  if (!repos.has(key)) {
    repos.set(key, {
      repo: key,
      url: skill.upstream.url || `https://github.com/${key}`,
      commits: new Set(),
      licenses: new Set(),
      skills: [],
    });
  }
  const entry = repos.get(key);
  if (skill.upstream.commit) entry.commits.add(skill.upstream.commit);
  entry.licenses.add(skill.license);
  entry.skills.push(skill);
}

const unverified = skills.filter((s) => ['unverified', 'unlicensed', 'unknown'].includes(s.license));

const noticeLines = [
  '# Third-Party Notices',
  '',
  `Generated from \`registry/skills.json\` on ${generated}. Do not edit by hand.`,
  '',
  'This repository vendors skill directories from permissively licensed upstream projects, verbatim.',
  'Each upstream skill keeps its exact source files and executable bits. Its `SOURCE.json` records the pinned commit, SHA-256 hashes, and inherited notices bundled under `upstream-licenses/`. Per-skill license files remain in their source locations.',
  '',
  'The repository-level MIT license in `LICENSE` covers the original work in this repository (curation, registry, CLI, documentation). It does not relicense vendored third-party content.',
  '',
  `## Vendored upstream projects (${repos.size})`,
  '',
];

for (const entry of [...repos.values()].sort((a, b) => a.repo.localeCompare(b.repo))) {
  noticeLines.push(`### [${entry.repo}](${entry.url})`, '');
  noticeLines.push(`- License: ${[...entry.licenses].join(', ')}`);
  noticeLines.push(`- Vendored commit: ${[...entry.commits].map((c) => `\`${c}\``).join(', ')}`);
  noticeLines.push(`- Skills: ${entry.skills.map((s) => `\`${s.id}\``).join(', ')}`);
  noticeLines.push('');
}

noticeLines.push('## Skills with unverified or missing licenses', '');
noticeLines.push(
  'These entries are legacy local copies, local installations, or attributed page extractions without a verified license. They are listed for transparency and remain the property of their respective authors. If you own one of these and want it removed or credited differently, open an issue.',
  ''
);
noticeLines.push('| Skill | License status | Origin | Detail |');
noticeLines.push('| :--- | :--- | :--- | :--- |');
for (const skill of unverified.sort((a, b) => a.id.localeCompare(b.id))) {
  noticeLines.push(
    `| \`${skill.id}\` | ${esc(skill.license)} | ${esc(skill.origin)} | ${cell(skill.licenseDetail || '—', 120)} |`
  );
}
noticeLines.push('');
const modelManifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'models', 'potion-base-8M', 'manifest.json'), 'utf8'));
noticeLines.push('## Bundled embedding model', '');
noticeLines.push(
  `- [${modelManifest.source.repo}](${modelManifest.source.url}) by MinishLab, ${modelManifest.source.license} license, distilled from ${modelManifest.source.distilledFrom}.`,
  `- Pinned revision \`${modelManifest.source.revision}\`; original weights SHA-256 \`${modelManifest.source.weightsSha256}\`.`,
  '- Shipped in `models/potion-base-8M/` as int8-quantized rows derived by `scripts/build-embedding-model.py`. The license text is in `models/potion-base-8M/LICENSE`.',
  ''
);
const motionDirectory = JSON.parse(fs.readFileSync(path.join(repoRoot, 'catalog', 'motion-directory.json'), 'utf8'));
noticeLines.push('## Link-only listings', '');
noticeLines.push(
  'The Motion Playbook directory lists work by other creators by name, with a link to the creator\'s own page. Nothing is copied from them: no code, prompts, previews or images. The effects, names and assets belong to their creators, and each creator\'s terms apply to anything taken from their site. See `docs/MOTION-DIRECTORY.md`.',
  ''
);
for (const listed of motionDirectory.sources) {
  const count = motionDirectory.items.length;
  noticeLines.push(`- [${listed.name}](${listed.url}): ${count} effects, read from [its free category](${listed.listingUrl}) on ${listed.capturedOn}. [Terms of use](${listed.termsUrl}).`);
}
noticeLines.push('');
noticeLines.push('## Not vendored', '');
noticeLines.push(
  'Paid products, unlicensed repositories, and system-prompt collections with unclear terms are linked from `registry/resources.json` rather than copied. See `docs/LICENSING.md` for the inclusion rules.'
);
noticeLines.push('');

emit('THIRD_PARTY_NOTICES.md', `${noticeLines.join('\n')}\n`);

console.log(`docs/SKILLS.md — ${skills.length} skills`);
console.log(`docs/RESOURCES.md — ${resources.length} resources`);
console.log(`THIRD_PARTY_NOTICES.md — ${repos.size} upstream projects, ${unverified.length} unverified entries`);

// A link-reading assistant needs a compact map even when it cannot call MCP.
const { workflows, additions } = require('../workflows/routes.json');
const resourceLinks = new Map(resources.map(({ id, url, pricing }) => [id, url + ' (' + pricing + ')']));
const { mayDeliver } = require('../lib/catalog-policy');
const allowedSkill = id => id && mayDeliver(id) ? id : undefined;
const guide = [
  '# KnackHound for a browsing assistant', '',
  'Start with the deliverable, existing stack and constraints from the conversation. If a missing detail changes which kit fits, ask one question about that detail. For example, ask whether a portfolio request means redesigning existing pages or drafting a static portfolio PDF.', '',
  'Choose the matching task below. Entries name skill IDs and resource URLs in stage order. Read only the first applicable skill at https://raw.githubusercontent.com/abrar225/KnackHound/main/skills/<id>/SKILL.md. Resolve its referenced files relative to that folder. SOURCE.json in the same folder records provenance and terms. Use supplied assets and respect limits such as mockups only, free references only and no deployment.', '',
  'Each line pairs a stage with its skill and reference links. Use extra guidance only when its condition applies. Skip stages outside the brief. For a catalog gap, say what is missing. With a connected server, call find_kit (never install or clone the repo into the project), confirm a candidate using get_kit with its kitId and original request, and load only the active stage skill via get_skill with compact: true.', '',
];
guide.push(
  '## Find web animation and motion examples', '',
  'Call find_motion with the desired interaction and allowed technology. Use get_motion with the exact ID to retrieve the default prompt, preview path, and source credit.',
  'From a checkout, use knackhound find-motion "<visual brief>" and knackhound get-motion <id>. The generated inventory is at catalog/motion-playbook.json.', '',
  '## Improve search and answer visibility', '',
  '- Technical SEO: frontend/fixing-metadata · ' + resourceLinks.get('marketing-skills-seo-audit'),
  '- AEO and GEO: ' + ['marketing-skills-ai-seo', 'google-ai-search-guide', 'awesome-open-geo'].map(id => resourceLinks.get(id)).join(' · '), '',
);
for (const route of workflows) {
  guide.push('## ' + route.title, '');
  for (const stage of route.stages) {
    const refs = [allowedSkill(stage.skill), ...(stage.resources || []).map((id) => resourceLinks.get(id))].filter(Boolean);
    guide.push('- ' + stage.id + ' (' + stage.effect + '): ' + refs.join(' · ') + '. ' + (allowedSkill(stage.skill) ? '' : stage.outcome + ' ') + stage.check);
  }
  for (const addition of additions.filter((item) => item.workflows.includes(route.id))) {
    const refs = [allowedSkill(addition.skill), ...(addition.resources || []).map((id) => resourceLinks.get(id))].filter(Boolean);
    const stack = addition.whenStack ? ' in ' + addition.whenStack.join('/') : '';
    guide.push('- For ' + addition.topics[0] + stack + ': ' + refs.join(' · '));
  }
  guide.push('');
}
emit('llms.txt', guide.join('\n'));
console.log('llms.txt — ' + workflows.length + ' task routes');

// --- Catalog counts in living documents -------------------------------------
// Values come from lib/catalog-counts.js. Markers: <!--count:key-->value<!--/count--> and the
// badge block between <!--counts:badges--> and <!--/counts:badges-->.
const { catalogCounts } = require('../lib/catalog-counts');
const counts = catalogCounts();
const number = (value) => value.toLocaleString('en-US');
const countValues = {
  curated: counts.curated.total, community: counts.federated.deliverable, deliverable: counts.deliverable,
  indexed: counts.indexed, resources: counts.resources, motion: counts.motion, unverified: counts.curated.unverifiedLicenses,
  domains: counts.domains,
};
const badge = (label, value) => `  <img alt="${number(value)} ${label}" src="https://img.shields.io/badge/${encodeURIComponent(label)}-${encodeURIComponent(number(value))}-14130F?style=flat-square">`;
const badges = [badge('deliverable skills', counts.deliverable), badge('curated skills', counts.curated.total),
  badge('verified community skills', counts.federated.deliverable), badge('Motion Playbook', counts.motion)].join('\n');
function fillCounts(text) {
  const filled = text.replace(/<!--count:([a-z]+)-->[^<]*<!--\/count-->/g, (match, key) => {
    if (!Object.hasOwn(countValues, key)) throw new Error('Unknown count marker: ' + key);
    return `<!--count:${key}-->${number(countValues[key])}<!--/count-->`;
  });
  return filled.replace(/(<!--counts:badges-->\n)[\s\S]*?(\n<!--\/counts:badges-->)/, `$1${badges}$2`);
}
for (const relative of ['README.md', 'AGENTS.md']) emit(relative, fillCounts(fs.readFileSync(path.join(repoRoot, relative), 'utf8')));
const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
packageJson.description = `The right skill for every AI agent task: a skill router and MCP server with hybrid search over ${number(counts.deliverable)} deliverable skills (${number(counts.curated.total)} curated, ${number(counts.federated.deliverable)} verified community), ${number(counts.resources)} resources and the Motion Playbook. Says so when nothing fits.`;
emit('package.json', JSON.stringify(packageJson, null, 2) + '\n');
// A small counts file for client components that must not bundle the registry.
emit('catalog/counts.json', JSON.stringify({ curated: counts.curated.total, deliverable: counts.deliverable,
  community: counts.federated.deliverable, indexed: counts.indexed, resources: counts.resources, motion: counts.motion }, null, 2) + '\n');

if (checkOnly) {
  if (drift.length) {
    console.error('Generated files are out of date: ' + drift.join(', ') + '. Run node scripts/build-docs.js.');
    process.exit(1);
  }
  console.log('Generated files are current.');
}

'use strict';

const { entries, groups, version } = require('../catalog/motion-playbook.json');
const { findListings } = require('./motion-directory');
const byId = new Map(entries.map((entry) => [entry.id, entry]));
const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const split = (value) => normalize(value).split(' ').filter(Boolean);
const words = (value) => new Set(split(value));
const phrase = (text, term) => text.includes(' ' + term + ' ');
const stem = (term) => term.length > 4 ? term.replace(/ies$/, 'y').replace(/(?<![su])s$/, '') : term;
const techniqueAliases = {
  'classic-ripple-click': ['button ripple', 'tap ripple'],
  'scroll-text-fill': ['scroll driven text reveal', 'scroll driven text highlight'],
  'color-theme': ['expanding circle from toggle', 'radial theme transition'],
  'mask-reveal': ['circular page transition', 'circular image reveal'],
};
const stop = new Set('a an the my our with without no for in on by is of to i want can how use using add help find suggest recommend show similar website webpage site app web ui nextjs existing animation animations effect effects component components motion playbook some'.split(' '));
const techName = (value) => normalize(value).replace(/\bwebgl\s*[12]\b/g, 'webgl').replace(/^react js$/, 'react').replace(/^three(?: js)?$/, 'three').replace(/^framer motion$/, 'motion');
const techExclusion = /\b(?:no|without|avoid|do not use)\s*-?\s*(WebGL(?:\s*[12])?|GSAP|Canvas|React|Three(?:\.js)?|Framer Motion)\b/gi;
const index = entries.map((entry) => ({
  entry,
  names: [entry.id, entry.title, ...entry.aliases, ...(techniqueAliases[entry.id] || [])].map(normalize).filter(Boolean),
  headline: new Set(split([entry.title, ...entry.aliases, ...entry.tags].join(' ')).map(stem)),
  detail: new Set(split([entry.summary, ...entry.tech, ...entry.interaction].join(' ')).map(stem)),
  tech: [entry.render, ...entry.tech, ...Object.keys(entry.deps)].map(techName),
}));
const hasTech = (tech, term) => {
  const key = techName(term);
  return key && tech.some((value) => value === key || phrase(' ' + value + ' ', key));
};

const detailPath = (id) => '/playbook/' + id;
const previewPath = (id) => '/motion-playbook/index.html#/c/' + id;

function findMotion({ query = '', group, interaction, includeTech = [], excludeTech = [], limit = 5 } = {}) {
  const brief = query.slice(0, 2000);
  const forbidden = [...excludeTech, ...[...brief.matchAll(techExclusion)].map((match) => match[1])];
  const text = ' ' + normalize(brief.replace(techExclusion, '')) + ' ';
  const terms = [...words(text)].filter((term) => !stop.has(term)).map(stem);
  const matches = index.flatMap(({ entry, names, headline, detail, tech }) => {
    if ((group && entry.group !== group) || (interaction && !entry.interaction.includes(interaction)) ||
        includeTech.some((term) => !hasTech(tech, term)) || forbidden.some((term) => hasTech(tech, term))) return [];
    const named = names.filter((name) => name.includes(' ') && phrase(text, name)).sort((a, b) => b.length - a.length)[0];
    const hits = terms.filter((term) => headline.has(term) || detail.has(term));
    if (!named && (terms.length ? hits.length < Math.min(2, terms.length) : !(group || interaction || includeTech.length))) return [];
    const exact = text.trim() === normalize(entry.id) ? 100 : 0;
    const score = exact + (named ? 35 + named.length : 0) +
      hits.reduce((sum, term) => sum + (headline.has(term) ? 5 : 2), 0) - (entry.concept ? 1 : 0);
    const { id, title, summary, tech: technologies, difficulty, concept } = entry;
    return [{ score, result: {
      id, title, summary, group: entry.group, render: entry.render, technology: technologies, interaction: entry.interaction,
      difficulty, previewAvailable: !concept, path: detailPath(id),
      matched: named ? [named, ...hits.filter((term) => !split(named).includes(term))] : hits,
    } }];
  });
  const take = Number.isInteger(limit) ? Math.max(1, Math.min(10, limit)) : 5;
  // Link-only listings from other creators sit beside the Playbook matches, never among them. The directory
  // has no group, interaction or technology data, so a brief that sets those filters skips it.
  const filtered = group || interaction || includeTech.length || forbidden.length;
  const directory = filtered ? null : findListings({ query: brief, limit: take });
  const listed = 'Link-only listings from other creators are under directory: open the url to preview an effect and get it from its creator. They have no KnackHound prompt.';
  return {
    version,
    matches: matches.sort((a, b) => b.score - a.score || a.result.id.localeCompare(b.result.id)).slice(0, take).map(({ result }) => result),
    ...(directory ? { directory } : {}),
    next: matches.length
      ? 'Use get_motion with an exact ID to read the default implementation prompt, dependencies and source credit.' + (directory ? ' ' + listed : '')
      : directory ? listed : 'Specify the visual effect, interaction, or allowed renderer to narrow the Playbook search.',
  };
}

function getMotion(id) {
  const entry = byId.get(id);
  return entry ? { ...entry, path: detailPath(id), previewPath: entry.concept ? null : previewPath(id) } : null;
}

// Playbook examples for a task, labelled with what each one depends on. With `cssOnly`, an example
// that needs JavaScript is still shown (it is the closest demonstration) but marked incompatible,
// with an approximation that is explicitly not equivalent.
function motionForTask(task, { kinds = [], cssOnly = false } = {}) {
  const motionTask = /\b(?:web animations?|motion playbook|page transition|scroll animation|scroll[- ]driven|text (?:reveal|animation)|shader|webgl|parallax|microinteractions?|dither(?:cn)?|(?:image|3d) (?:gallery|carousel))\b/i.test(task) ||
    kinds.includes('ui-animation');
  if (!motionTask) return [];
  return findMotion({ query: task, limit: 3 }).matches.map(({ id, title, path }) => {
    const entry = byId.get(id);
    const requires = Object.keys(entry.deps || {});
    const needsScript = requires.length > 0 || entry.render === 'canvas' || entry.render === 'webgl' ||
      entry.tech.some((tech) => /\b(?:JS|GSAP|Lenis|Three|WebGL|Canvas)\b/i.test(tech));
    const example = { id, title, path, ...(requires.length ? { requires } : {}) };
    if (!cssOnly) return example;
    if (!needsScript) return { ...example, cssOnly: true };
    const follows = entry.interaction.includes('pointer');
    return { ...example, cssOnly: false,
      mismatch: 'This example uses ' + (requires.join(', ') || 'JavaScript') + ', so it is not CSS-only.',
      approximation: follows
        ? 'CSS-only approximation: move the element a fixed distance on :hover and :focus-visible with a transition, and remove the movement under prefers-reduced-motion. It does not follow the pointer, so it is not equivalent.'
        : 'CSS-only approximation: rebuild the effect with transitions or keyframes and honor prefers-reduced-motion. It will not match the example exactly.' };
  });
}

module.exports = { entries, groups, findMotion, getMotion, motionForTask };

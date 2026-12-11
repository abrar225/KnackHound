'use strict';

// Link-only listings of animations made by other creators (see docs/MOTION-DIRECTORY.md).
// A listing is a name, a family label and a link to the creator's own page. It never carries
// the creator's code, a prompt, a preview or an image, and it is not a Motion Playbook entry.

const { sources, families, items } = require('../catalog/motion-directory.json');

const DIRECTORY_PATH = '/playbook/directory';
const sourceById = new Map(sources.map((source) => [source.id, source]));
const familyById = new Map(families.map((family) => [family.id, family]));
const itemById = new Map(items.map((item) => [item.id, item]));

// Items that exist for another platform or output a picture are kept out of web searches unless the query asks for them.
const webRunnable = new Set(['web', 'pixel-frames', 'website-unverified']);
const nativeIntent = /\b(?:swiftui|ios|iphone|android|native|react native|expo|mobile)\b/i;
const imageIntent = /\b(?:gif|png|image output)\b/i;

const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const stem = (term) => {
  const base = term.length > 4 ? term.replace(/ies$/, 'y').replace(/(?<![su])s$/, '') : term;
  return /^load(?:ing|er)$/.test(base) ? 'load' : base;
};
const tokens = (value) => normalize(value).split(' ').filter(Boolean).map(stem);
const stop = new Set(('a an the my our with without no for in on by is of to i want can how use using add help find suggest recommend show similar ' +
  'website webpage site app web ui nextjs existing animation animations animated effect effects component components motion playbook some metalforge free ' +
  'what which does do have has offer offers many all any list').split(' '));

const sourceInfo = (id) => {
  const { name, url, termsUrl, credit } = sourceById.get(id);
  return { id, name, url, termsUrl, credit };
};
const familyOf = (item) => (item.family ? familyById.get(item.family) : null);
const summary = (item) => ({
  id: item.id, title: item.title, ...(item.family ? { family: item.family } : {}),
  url: item.url, web: item.web, ...(item.platforms ? { platforms: item.platforms } : {}),
});

// Index once: the title and family words of every item.
const index = items.map((item) => ({
  item,
  title: new Set(tokens(item.title)),
  name: ' ' + normalize(item.title) + ' ',
  family: new Set(tokens(familyOf(item)?.title ?? '')),
}));
const familyIndex = families.map((family) => ({ family, words: new Set(tokens(family.title)) }));

/**
 * Listings that match a visual brief. Returns null when nothing matches, so callers can leave the field out.
 * Matching is deliberate: a listing needs its name in the brief, or enough of its words to be a real match.
 */
function findListings({ query = '', limit = 5 } = {}) {
  const brief = String(query).slice(0, 2000);
  const allowNative = nativeIntent.test(brief);
  const allowImage = imageIntent.test(brief);
  const brand = /\bmetalforge\b/i.test(brief);
  // Platform and output words choose what may be listed. They are not words to match against names.
  const wanted = brief.replace(nativeIntent, ' ').replace(imageIntent, ' ');
  const text = ' ' + normalize(wanted) + ' ';
  const terms = [...new Set(tokens(wanted).filter((term) => !stop.has(term)))];
  if (!terms.length && !brand) return null;
  const need = Math.min(2, terms.length);

  const matched = index.flatMap(({ item, title, name, family }) => {
    if (!webRunnable.has(item.web) && !(item.web === 'native-only' && allowNative) && !(item.web === 'image-output' && allowImage)) return [];
    const named = name.trim().length > 3 && text.includes(name);
    const hits = terms.filter((term) => title.has(term)).length;
    if (!named && hits < need) return [];
    const familyHits = terms.filter((term) => family.has(term)).length;
    return [{ item, score: (named ? 10 + name.length : 0) + hits * 5 + familyHits }];
  }).sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));

  const matchedFamilies = familyIndex.flatMap(({ family, words }) => {
    const hits = terms.filter((term) => words.has(term)).length;
    return hits >= need ? [{ family, hits }] : [];
  }).sort((a, b) => b.hits - a.hits || b.family.itemCount - a.family.itemCount || a.family.id.localeCompare(b.family.id));

  // Naming the creator alone is a request for what they have: show the families, not an arbitrary item.
  const overview = brand && !terms.length;
  if (!overview && !matched.length && !matchedFamilies.length) return null;
  const take = Number.isInteger(limit) ? Math.max(1, Math.min(10, limit)) : 5;
  return {
    source: sourceInfo('metalforge'),
    note: 'Link-only listings from another creator. KnackHound hosts no code, prompt or preview for them. Open the url to preview an effect and get it from its creator under their terms.',
    families: (overview ? families.map((family) => ({ family })) : matchedFamilies.slice(0, 3)).slice(0, overview ? take : 3).map(({ family }) => ({
      id: family.id, title: family.title, itemCount: family.itemCount, path: DIRECTORY_PATH + '#' + family.id,
    })),
    items: overview ? [] : matched.slice(0, take).map(({ item }) => summary(item)),
    path: DIRECTORY_PATH,
  };
}

const note = 'Link-only listing. KnackHound hosts no code, prompt or preview for this effect. Open the url to preview it and get it from its creator under their terms.';

/** One listing by exact ID: an item, or a family with its member links. Null for anything else. */
function getListing(id) {
  const item = itemById.get(id);
  if (item) {
    const family = familyOf(item);
    return {
      ...summary(item), kind: 'external-listing', source: sourceInfo('metalforge'),
      ...(family ? { familyTitle: family.title } : {}),
      credit: sourceById.get('metalforge').credit, prompt: null, previewPath: null,
      path: DIRECTORY_PATH + '#' + item.id, note,
    };
  }
  const family = familyById.get(id);
  if (family) {
    const members = items.filter((entry) => entry.family === family.id);
    const cap = 60;
    return {
      id: family.id, title: family.title, kind: 'external-listing-family', source: sourceInfo(family.source),
      itemCount: family.itemCount, items: members.slice(0, cap).map(summary),
      ...(members.length > cap ? { more: 'Showing ' + cap + ' of ' + members.length + '. The rest are listed at ' + DIRECTORY_PATH + '#' + family.id + '.' } : {}),
      credit: sourceById.get(family.source).credit, prompt: null, previewPath: null,
      path: DIRECTORY_PATH + '#' + family.id, note,
    };
  }
  return null;
}

module.exports = { DIRECTORY_PATH, sources, families, items, findListings, getListing };

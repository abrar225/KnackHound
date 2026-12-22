'use strict';

const { requestBytes } = require('./federation');

// Only these public catalog labels can become outbound search terms.
const categories = new Map([
  ['video-editor-project', 'video editor project'], ['motion-video', 'motion graphics'],
  ['audio-cleanup', 'audio editing'], ['captions', 'video captions'],
  ['static-graphic', 'graphic design'], ['brand-guide', 'brand guidelines'],
  ['ui-design', 'interface design'], ['design-system-doc', 'design system'],
  ['social-copy', 'social media writing'], ['newsletter', 'newsletter writing'],
  ['mobile-app', 'mobile development'], ['data-analysis', 'data analytics'],
  ['spreadsheet', 'spreadsheet authoring'], ['presentation', 'presentation authoring'],
  ['document', 'document authoring'], ['accessibility-review', 'web accessibility'],
  ['ci-cd', 'ci cd workflow'], ['infrastructure-ops', 'infrastructure as code'],
  ['seo-optimization', 'seo optimization'], ['email-marketing', 'email marketing'],
]);
const tools = new Map([
  ['davinci-resolve', 'davinci resolve'], ['premiere-pro', 'premiere pro'], ['after-effects', 'after effects'],
  ['final-cut-pro', 'final cut pro'], ['ffmpeg', 'ffmpeg'], ['remotion', 'remotion'],
  ['figma', 'figma'], ['inkscape', 'inkscape'], ['linkedin', 'linkedin'],
  ['instagram', 'instagram'], ['flutter', 'flutter'], ['react-native', 'react native'],
]);
const maxResults = 3;
const trustedPublishers = new Set(require('../catalog/federated/sources.json').firstParty
  .map(({ repo }) => repo.split('/')[0].toLowerCase()));

function mode({ env = process.env, website = false } = {}) {
  return env.KNACKHOUND_UPSTREAM_SEARCH ?? env.SKILLKIT_UPSTREAM_SEARCH ?? (website ? 'auto' : '0');
}

function approvedLinks(results, site) {
  const links = new Map();
  if (!Array.isArray(results)) return [];
  for (const item of results) {
    if (typeof item?.url !== 'string' || item.url.length > 300) continue;
    let url;
    try { url = new URL(item.url); } catch { continue; }
    if (url.origin !== 'https://' + site || url.username || url.password || url.search || url.hash) continue;
    links.set(url.href, { id: site, url: url.href, status: 'discovery-only' });
    if (links.size === maxResults) break;
  }
  return [...links.values()];
}

function maySearch(contract, options) {
  if (!['1', 'auto'].includes(mode(options)) || contract.clarification ||
      contract.constraints?.includes('no-cloud') ||
      /\b(?:offline|local only|no (?:external|web|internet|online|network|search|browsing)|(?:do not|don['’]t|never|without) (?:use |using |go |access )?(?:the )?(?:online|search\w*|brows\w*|web|internet|external|network)|only (?:local|internal))\b/i.test(contract.task || '')) return false;
  const { sensitive } = require('./everyday');
  return !sensitive.test([contract.task, ...contract.deliverables.map(d => d.text), ...(contract.qualityBar || [])].join(' '));
}

// A separate opt-in lookup. Never extract a provider query from the brief.
const doiPattern = /^10\.\d{4,9}\/[a-zA-Z0-9][a-zA-Z0-9._;()-]{0,119}$/;
async function citationMetadata(doi, contract, options = {}) {
  const { env = process.env, fetchImpl } = options;
  if (env.KNACKHOUND_CROSSREF_LOOKUP !== '1' || !maySearch(contract, options) || !doiPattern.test(doi)) return;
  try {
    const bytes = await requestBytes('https://api.crossref.org/works/' + doi, {
      fetchImpl, limit: 128 * 1024, timeout: 2500, headers: { Accept: 'application/json' }
    });
    const { status, message } = JSON.parse(bytes);
    const title = message?.title?.[0];
    const year = message?.published?.['date-parts']?.[0]?.[0];
    if (status !== 'ok' || message?.DOI?.toLowerCase() !== doi.toLowerCase() ||
        !Array.isArray(message.title) || typeof title !== 'string' || !title.trim() || title.length > 200 ||
        /[\p{Cc}\p{Cf}<>]/u.test(title) || !Number.isInteger(year) || year < 1000 || year > 9999) return;
    return { source: 'Crossref', doi, title: title.trim(), year };
  } catch {
    return;
  }
}

// Only anonymous, automatic GitHub requests with fixed public query terms.
// Share in-flight work and short-lived successes per transport. Store neither
// prompts nor credentials. Explicit requests always bypass the cache.
const searches = new WeakMap();
async function publicSearch(transport, url, load) {
  let cache = searches.get(transport);
  if (!cache) searches.set(transport, cache = new Map());
  let entry = cache.get(url);
  if (!entry || entry.expires <= Date.now()) {
    if (cache.size >= 64) cache.delete(cache.keys().next().value);
    entry = { expires: Date.now() + 60_000, pending: load() };
    cache.set(url, entry);
  }
  try {
    const results = await entry.pending;
    return results.map(item => ({ ...item }));
  } catch (error) {
    if (cache.get(url) === entry) cache.delete(url);
    throw error;
  }
}

async function searchUpstream(contract, covers, options = {}) {
  const { env = process.env, fetchImpl } = options;
  if (!maySearch(contract, options)) return [];
  const { everydayTopic } = require('./everyday');
  const topic = everydayTopic(contract);
  if (topic?.localOnly) return [];
  const request = contract.deliverables.find(({ kind, tools: required }, index) =>
    covers[index]?.gaps.length && (topic || categories.has(kind)) &&
    required.every(tool => (tools.has(tool) || (topic && ['excel','powerpoint'].includes(tool))) &&
      !contract.forbiddenTools.includes(tool)));
  if (!request) return [];
  const web = topic && env.KNACKHOUND_BRAVE_SEARCH_KEY;
  const url = new URL(web ? 'https://api.search.brave.com/res/v1/web/search' : 'https://api.github.com/search/repositories');
  const headers = { Accept: 'application/json', 'User-Agent': 'KnackHound-Catalog-Search' };
  if (web) {
    url.search = new URLSearchParams({ q: 'site:' + topic.site + ' ' + topic.topic, count: String(maxResults) });
    headers['X-Subscription-Token'] = env.KNACKHOUND_BRAVE_SEARCH_KEY;
  } else {
    const q = ['topic:agent-skills', topic?.topic || categories.get(request.kind), tools.get(request.tools[0])].filter(Boolean).join(' ');
    url.search = new URLSearchParams({ q, per_page: String(maxResults) });
  }
  const automatic = mode(options) === 'auto';
  const load = async () => {
    const bytes = await requestBytes(url.href, { fetchImpl, limit: 64 * 1024, timeout: 2500, headers });
    const result = JSON.parse(bytes);
    if (web) return approvedLinks(result.web?.results, topic.site);
    if (!Array.isArray(result.items) || result.incomplete_results) throw Error('Invalid discovery response');
    return result.items.slice(0, maxResults).flatMap(({ full_name }) =>
      typeof full_name === 'string' && /^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,64}$/i.test(full_name) &&
          !/\/\.{1,2}$/.test(full_name) &&
          (!automatic || trustedPublishers.has(full_name.split('/')[0].toLowerCase()))
        ? [{ id: full_name, url: 'https://github.com/' + full_name, status: 'discovery-only' }] : []);
  };
  try {
    if (automatic && !web && !options.refresh) return await publicSearch(fetchImpl || globalThis.fetch, url.href, load);
    return await load();
  } catch {
    return [];
  }
}

module.exports = { searchUpstream, mode, citationMetadata, doiPattern };

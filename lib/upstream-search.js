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

async function searchUpstream(contract, covers, options = {}) {
  const { env = process.env, fetchImpl } = options;
  if (!['1', 'auto'].includes(mode(options)) || contract.clarification ||
      contract.constraints?.includes('no-cloud') ||
      /\b(?:offline|local only|no (?:external|web|internet|online|network|search|browsing)|(?:do not|don['’]t|never|without) (?:use |using |go |access )?(?:the )?(?:online|search\w*|brows\w*|web|internet|external|network)|only (?:local|internal))\b/i.test(contract.task || '')) return [];
  const { everydayTopic, sensitive } = require('./everyday');
  if (sensitive.test([contract.task, ...contract.deliverables.map(d => d.text), ...(contract.qualityBar || [])].join(' '))) return [];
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
  try {
    const bytes = await requestBytes(url.href, { fetchImpl, limit: 64 * 1024, timeout: 2500, headers });
    const result = JSON.parse(bytes);
    if (web) return approvedLinks(result.web?.results, topic.site);
    if (!Array.isArray(result.items)) return [];
    const automatic = mode(options) === 'auto';
    return result.items.slice(0, maxResults).flatMap(({ full_name }) =>
      typeof full_name === 'string' && /^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,64}$/i.test(full_name) &&
          !/\/\.{1,2}$/.test(full_name) &&
          (!automatic || trustedPublishers.has(full_name.split('/')[0].toLowerCase()))
        ? [{ id: full_name, url: 'https://github.com/' + full_name, status: 'discovery-only' }] : []);
  } catch {
    return [];
  }
}

module.exports = { searchUpstream, mode };

'use strict';

const { createHash } = require('node:crypto');
const { assemble, buildKit, inputSchema } = require('./task-kit');
const { searchUpstream, mode, citationMetadata, doiPattern } = require('./upstream-search');

const cardLimit = 2048;
const candidateLimit = 8;
const idPattern = /^kit3-[a-f0-9]{32}$/;
const cardInputSchema = { ...inputSchema, properties: { ...inputSchema.properties,
  upstream: { type: 'boolean', description: 'False disables external discovery. Gap searches use public topic labels only.' },
  ...(process.env.KNACKHOUND_CROSSREF_LOOKUP === '1' ? { verifyDoi: { type: 'string', pattern: doiPattern.source,
    description: 'Only with permission to send this public DOI to Crossref for metadata. Never send private text.' } } : {}),
} };
const getKitSchema = {
  type: 'object',
  properties: {
    kitId: { type: 'string', pattern: idPattern.source },
    request: cardInputSchema,
  },
  required: ['kitId', 'request'],
  additionalProperties: false,
};

// Bound the actual MCP response, including the text fallback and JSON-RPC framing.
function discoveryResult(card) {
  // Text-only hosts can act without replaying the whole request to get_kit.
  // No need to repeat the opaque expansion ID for a complete reference-only step.
  const inline = card.status === 'partial' && card.stages.length === 1 && !card.skills.length &&
    !card.candidates?.length && card.resources.length === 1 && !card.alternatives && card.gaps?.length === 1;
  const text = card.question || [
    inline ? card.status : [card.status, card.kitId].filter(Boolean).join(' · '),
    card.gaps?.[0],
    card.citation ? 'Crossref metadata only. ' + JSON.stringify(card.citation.title) + ' (' + card.citation.year + ') https://doi.org/' + card.citation.doi : null,
    card.requiresNetwork ? 'Offline? Skip the first skill.' : null,
    card.skills[0]?.id || (card.candidates?.length ? 'Unverified: ' + card.candidates[0].id : null),
    ...card.stages.slice(0, 2).map(stage => stage.check),
    ...card.resources.slice(0, card.stages.length > 1 && !card.skills.length ? 2 : 1).map(r => r.url),
    card.discovery?.length ? 'Unverified source: ' + card.discovery[0].url : null,
    card.followUp,
  ].filter(Boolean).join('\n');
  return { structuredContent: card, content: [{ type: 'text', text }] };
}
function responseBytes(card) {
  return Buffer.byteLength(JSON.stringify({ jsonrpc: '2.0', id: 1, result: discoveryResult(card) }));
}
const fits = card => responseBytes(card) <= cardLimit;
const ids = (items) => items.map(({ id }) => id);
const short = (text, length) => Array.from(text).length > length ?
  Array.from(text).slice(0, length - 1).join('') + '…' : text;

function kitId(kit, covers) {
  if (!kit.stages.length) return null;
  // Only stable catalog IDs and normalized constraints enter a selection ID.
  const footprint = [
    kit.status, [...kit.constraints].sort(), covers.map(({ kind, candidate }) => [kind, candidate]),
    kit.stages.map(({ id, skills, resources }) => [id, skills, resources]),
  ];
  return 'kit3-' + createHash('sha256').update(JSON.stringify(footprint)).digest('hex').slice(0, 32);
}

function variants({ ranked, contract, kit, covers, available }) {
  const primary = { kit, kitId: kitId(kit, covers) };
  if (!primary.kitId) return [primary];
  const choices = ranked.map(([best]) => best);
  const distinct = new Set([JSON.stringify([ids(kit.skills), ids(kit.resources)])]);
  const results = [primary];
  // Substitute one eligible choice at a time so compound kits retain coverage
  // of each other required output. Consider the next rank across all outputs.
  for (let rank = 1; rank < Math.max(...ranked.map((items) => items.length)); rank++) {
    for (const [index, options] of ranked.entries()) {
      const choice = options[rank];
      if (!choice || choice.gaps.length > choices[index].gaps.length) continue;
      const selection = [...choices];
      selection[index] = choice;
      const { kit: alternative, covers: coverage } = buildKit(contract, selection, available);
      const refs = JSON.stringify([ids(alternative.skills), ids(alternative.resources)]);
      if (distinct.has(refs)) continue;
      distinct.add(refs);
      results.push({ kit: alternative, kitId: kitId(alternative, coverage), choice });
      if (results.length === candidateLimit) return results;
    }
  }
  return results;
}

function summarize({ kit, kitId: id, choice }) {
  return {
    kitId: id,
    title: short(choice.match.candidate.title || choice.match.candidate.id, 28),
    status: kit.status,
    skills: ids(kit.skills).slice(0, 3),
    resources: ids(kit.resources).slice(0, 2),
    check: short(choice.stages[0].check, 32),
    ...(kit.gaps?.length ? { misses: short(kit.gaps[0], 45) } : {}),
  };
}

function compact(primary, alternatives) {
  const { kit, kitId } = primary;
  const { motion, ...main } = kit;
  const card = { version: 3, kitId, ...main };
  if (card.followUp) card.followUp = short(card.followUp, 160);
  if (card.question) {
    card.question = short(card.question, 160);
    if (card.choices?.length) card.defaultWorkflow = card.choices[0].id;
  }
  if (card.gaps) {
    card.gaps = card.gaps.slice(0, 4).map((gap) => short(gap, 130));
    if (card.gaps.length !== kit.gaps.length) card.more = true;
  }
  if (card.kitId) {
    card.skills = card.skills.map(({ id, license, role }) => ({ id, license, role }));
    card.resources = card.resources.map(({ id, name, pricing, url }) => ({ id, name, pricing, url }));
    card.stages = card.stages.slice(0, 2).map(({ id, check }) => ({ id, check }));
    // A self-contained answer has no extra steps to load.
    if (!(kit.stages.length === 1 && kit.stages[0].id.endsWith('/evidence'))) card.more = true;
  }
  // A single reference already names the topic in its stage and resource.
  if (card.stages.length === 1 && !card.skills.length && !card.candidates?.length &&
      card.resources.length === 1 && card.gaps?.length === 1 && card.gaps[0].startsWith('No verified skill for ')) {
    card.gaps = ['No verified skill.'];
  }
  // Keep license and requirements. Ranking diagnostics remain available in the full kit.
  if (card.candidates) card.candidates = card.candidates.map(({ why, covers, missing, ...ref }) => ({
    ...ref, ...(covers?.length ? { covers } : {}), ...(missing?.length ? { missing } : {}),
  }));
  // Keep the first justification. Secondary catalog descriptions are previews.
  // Scope notes, licenses and unmet requirements must remain intact.
  if (card.status === 'no_match') {
    for (const candidate of card.candidates?.slice(1) || []) {
      if (!candidate.fit && !candidate.missing?.length) candidate.reason = short(candidate.reason, 52);
    }
  }
  if (card.candidates?.length && card.gaps?.[0] === card.candidates[0].reason) {
    card.candidates[0].reason = 'Supporting step only.';
  }
  if (card.candidates && !fits(card)) {
    card.candidates = card.candidates.map(({ id, reason, license, covers, missing, fit }) =>
      ({ id, reason: short(reason, 52), license, covers, missing, ...(fit ? { fit } : {}) }));
  }
  // Keep a complete next check and a usable link ahead of secondary matches.
  while (!fits(card)) {
    if (card.candidates?.length > 1) card.candidates.pop();
    else if (card.gaps?.length > 1) card.gaps.pop();
    else if (card.resources.length > 1) card.resources.pop();
    else if (card.skills.length > 1) card.skills.pop();
    else if (card.stages.length > 1) card.stages.pop();
    else if (card.interpretedAs) delete card.interpretedAs;
    else if (card.candidates?.length) card.candidates.pop();
    else if (card.resources.length) card.resources.pop();
    else if (card.stages.length) card.stages.pop();
    else if (card.gaps?.[0]?.length > 60) card.gaps[0] = short(card.gaps[0], 58);
    else if (card.followUp) delete card.followUp;
    else if (card.question?.length > 70) card.question = short(card.question, 68);
    else break;
    card.more = true;
  }
  if (motion?.length) {
    const ids = motion.map(({ id }) => id);
    for (const id of ids) {
      const next = [...(card.motion || []), id];
      if (!fits({ ...card, motion: next })) break;
      card.motion = next;
    }
  }
  // Stop once five distinct skills are visible. Repeated references in a
  // compound kit do not buy the agent another option.
  const visible = new Set([...ids(card.skills), ...ids(card.candidates || [])]);
  for (const alternative of alternatives.map(summarize)) {
    if (visible.size >= 5) break;
    if (alternative.skills.length && alternative.skills.every(id => visible.has(id))) continue;
    const next = [...(card.alternatives || []), alternative];
    if (!fits({ ...card, alternatives: next })) {
      // Keep a secondary choice accessible without repeating its stage details.
      delete alternative.check;
      delete alternative.resources;
      if (!fits({ ...card, alternatives: next })) break;
    }
    card.alternatives = next;
    for (const id of alternative.skills) visible.add(id);
  }
  return card;
}

function cardSelection(input = {}, options) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      (Object.hasOwn(input, 'upstream') && typeof input.upstream !== 'boolean')) throw new Error('Invalid kit request.');
  const { upstream, verifyDoi, ...request } = input;
  if (verifyDoi !== undefined && (typeof verifyDoi !== 'string' || !doiPattern.test(verifyDoi))) throw new Error('Invalid public DOI.');
  return assemble(request, options);
}

function findKitCards(input, options) {
  const [primary, ...alternatives] = variants(cardSelection(input, options));
  return compact(primary, alternatives);
}

async function discoverKitCards(input, options) {
  if (input?.upstream === false || (!input?.verifyDoi && input?.upstream !== true && mode(options) !== 'auto')) return findKitCards(input, options);
  const assembled = cardSelection(input, options);
  const [primary, ...alternatives] = variants(assembled);
  const card = compact(primary, alternatives);
  if (card.status === 'ready' || card.question || assembled.skipDiscovery) return card;
  if (input.verifyDoi) {
    if (card.stages[0]?.id !== 'academic-literature-search/review') return card;
    const citation = await citationMetadata(input.verifyDoi, assembled.contract, options);
    if (citation && fits({ ...card, citation })) return { ...card, citation };
    const fallback = { ...card, gaps: ['DOI unverified. Check the publisher.', ...card.gaps] };
    return fits(fallback) ? fallback : card;
  }
  // A reference and a usable method already answer this step. Explicit searches still work.
  if (!input.upstream && assembled.inline && card.resources.length && card.stages.length) return card;
  // Automatic discovery fills gaps. A local candidate and reference already cover the same step.
  if (!input.upstream && card.stages.length === 1 && card.resources.length && card.candidates?.length &&
      !card.candidates[0].missing?.length && assembled.contract.qualityBar.length === 0) return card;
  // Leave room for a link without losing the primary recommendation or its check.
  const preview = { ...card };
  delete preview.alternatives;
  if (card.candidates) preview.candidates = card.candidates.slice(0, 1);
  if (responseBytes(preview) > cardLimit - 170) return card;
  const discovery = await searchUpstream(assembled.contract, assembled.covers, { ...options, refresh: input.upstream === true });
  for (const item of discovery) {
    const next = [...(card.discovery || []), item];
    if (fits({ ...card, discovery: next })) card.discovery = next;
    else if (!card.discovery && fits({ ...preview, discovery: next, more: true })) return { ...preview, discovery: next, more: true };
    else break;
  }
  return card;
}

function getKit(input, options) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
    Object.keys(input).some((key) => key !== 'kitId' && key !== 'request') ||
    typeof input.kitId !== 'string' || !idPattern.test(input.kitId) || !Object.hasOwn(input, 'request')) {
    throw new Error('Pass a kit ID and its original routing request.');
  }
  const [primary, ...alternatives] = variants(cardSelection(input.request, options));
  const card = compact(primary, alternatives);
  const allowed = [card.kitId, ...(card.alternatives || []).map(({ kitId }) => kitId)];
  const match = allowed.includes(input.kitId) && [primary, ...alternatives].find(({ kitId }) => kitId === input.kitId);
  if (!match) throw new Error('This kit ID is unavailable for the request. Find matching kits again.');
  return { version: 3, kitId: match.kitId, ...match.kit };
}

module.exports = { findKitCards, discoverKitCards, getKit, cardInputSchema, getKitSchema, cardLimit, discoveryResult, responseBytes };

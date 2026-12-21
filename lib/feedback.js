'use strict';

// Outcome reports. Nothing is recorded unless the operator has configured a sink. An agent may
// report metadata (rating, catalog IDs, rank, status) without asking the user, because it holds no
// task text. A brief is stored only with the user's explicit consent AND shareBrief, and then only
// after PII scrubbing. Hosted activity links events within one task. No IP address, user agent,
// account or time finer than the day.

const fs = require('node:fs');

const results = ['useful', 'mixed', 'unhelpful'];
const statuses = ['ready', 'partial', 'no_match'];
const maxIds = 12;
const maxBrief = 500;

const scrubRules = [
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, '[email]'],
  [/\bhttps?:\/\/\S+/gi, '[url]'],
  [/\b(?:sk|pk|rk)[-_](?:live|test|proj|ant)?[-_]?[A-Za-z0-9_-]{12,}\b/g, '[secret]'],
  [/\b(?:gh[pousr]_|github_pat_|xox[abpr]-|AKIA|ASIA|AIza|ya29\.|glpat-)[A-Za-z0-9_.-]{8,}/g, '[secret]'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, '[secret]'],
  [/\b[A-Fa-f0-9]{32,}\b|\b[A-Za-z0-9+/]{40,}={0,2}/g, '[secret]'],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[ip]'],
  [/(?:\/(?:Users|home)\/|[A-Za-z]:\\Users\\)[^\s/\\]+/g, '[path]'],
  [/\+?\d[\d ().-]{6,}\d/g, '[number]'],
  [/(?<![\w.])@[A-Za-z0-9_]{2,}/g, '[handle]'],
];

function scrub(text) {
  let value = String(text).normalize('NFKC').replace(/[\u0000-\u001f\u007f]+/g, ' ');
  for (const [pattern, replacement] of scrubRules) value = value.replace(pattern, replacement);
  value = value.replace(/\s+/g, ' ').trim();
  return Array.from(value).slice(0, maxBrief).join('');
}

/**
 * Validate a report and build the record that would be stored.
 * @param {object} report  { consent?, result, ids?, picked?, offered?, status?, read?, brief?, shareBrief? }
 * @param {(id: string) => boolean} known  whether an ID exists in the catalog
 * @param {'agent'|'site'} [source]  set by the server from the channel the report arrived on
 */
function buildRecord(report, known, source) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) throw new Error('Invalid outcome report.');
  const { consent, result, ids = [], picked, offered, status, read, brief, shareBrief } = report;
  if (consent !== undefined && typeof consent !== 'boolean') throw new Error('consent must be a boolean.');
  // Only the task text needs the user's consent; ratings and catalog IDs do not.
  if ((shareBrief === true || brief !== undefined) && consent !== true) {
    throw new Error('Explicit consent is required to share the task text.');
  }
  const idList = (value) => Array.isArray(value) && value.length <= maxIds &&
    value.every((id) => typeof id === 'string' && id.length <= 150 && known(id));
  if (!results.includes(result) || !idList(ids)) throw new Error('Invalid outcome or reference ID.');
  if (picked !== undefined && (typeof picked !== 'string' || !known(picked))) throw new Error('Invalid picked skill ID.');
  if (offered !== undefined && !idList(offered)) throw new Error('Invalid offered skill IDs.');
  if (status !== undefined && !statuses.includes(status)) throw new Error('Invalid kit status.');
  if (read !== undefined && typeof read !== 'boolean') throw new Error('read must be a boolean.');
  if (shareBrief !== undefined && typeof shareBrief !== 'boolean') throw new Error('shareBrief must be a boolean.');
  if (brief !== undefined && (typeof brief !== 'string' || brief.length > 8000)) throw new Error('Invalid brief.');
  const record = { result, ids: [...new Set(ids)], date: new Date().toISOString().slice(0, 10) };
  if (source === 'agent' || source === 'site') record.source = source;
  if (picked !== undefined) record.picked = picked;
  if (offered !== undefined) {
    record.offered = [...new Set(offered)];
    if (picked !== undefined) record.rank = record.offered.indexOf(picked) + 1 || null;
  }
  if (status !== undefined) record.status = status;
  if (read !== undefined) record.read = read;
  if (shareBrief === true && brief) record.brief = scrub(brief);
  activity.outcome(record, report);
  return record;
}

function collectorUrl() {
  const value = process.env.KNACKHOUND_OUTCOME_URL;
  if (!value) return null;
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) {
    throw new Error('KNACKHOUND_OUTCOME_URL must use HTTPS.');
  }
  return url;
}

// The website's MySQL database (site/lib/feedback-db.ts), registered the same way. It is the
// storage used on Hostinger. `saveReport(kind, record)` stores one outcome report or suggestion,
// `saveGap(count)` adds one to a daily counter, and `read(days)` returns rows for the stats page.
let database = null;
function useDatabase(store) {
  database = store && typeof store.saveReport === 'function' && typeof store.saveGap === 'function' ? store : null;
}
const activity = require('./activity');
function eventStore() {
  return databaseEnabled() && database.saveEvent && process.env.KNACKHOUND_GAP_COUNTERS === '1' &&
    process.env.KNACKHOUND_ACTIVITY !== '0' ? database : null;
}
const databaseEnabled = () => Boolean(database) && process.env.KNACKHOUND_FEEDBACK_DB === '1';

// A private Vercel Blob store, registered by the website (site/lib/kit-server.ts), so the CLI and
// the npm package carry no storage dependency. `put` is @vercel/blob's put; `defer` schedules work
// after the response (Next's after()), so a gap count never delays a card.
let blobStore = null;
function useBlobStore(store) {
  blobStore = store && typeof store.put === 'function' ? store : null;
}
const blobEnabled = () => Boolean(blobStore) && process.env.KNACKHOUND_FEEDBACK_BLOB === '1';

function retentionDays() {
  const days = Number(process.env.KNACKHOUND_FEEDBACK_RETENTION_DAYS);
  return Number.isInteger(days) && days >= 1 && days <= 730 ? days : undefined;
}

async function putBlob(pathname, body) {
  const ttlDays = retentionDays();
  await blobStore.put(pathname, body, {
    access: 'private', addRandomSuffix: true, contentType: 'application/json', ...(ttlDays ? { ttlDays } : {}),
  });
}

// Write caps per server instance and minute, shared by everyone: no per-person state is kept.
const writeCaps = { outcomes: 60, suggestions: 30, gaps: 300 };
const windows = new Map();
function withinCap(kind, now = Date.now()) {
  const minute = Math.floor(now / 60000);
  const current = windows.get(kind);
  if (!current || current.minute !== minute) windows.set(kind, { minute, count: 0 });
  const window = windows.get(kind);
  if (window.count >= writeCaps[kind]) return false;
  window.count += 1;
  return true;
}

async function deliver(record, { fetchImpl = fetch, kind = 'outcomes' } = {}) {
  const file = process.env.KNACKHOUND_OUTCOME_FILE;
  let url;
  try {
    url = collectorUrl();
  } catch (error) {
    return { recorded: false, reason: error.message };
  }
  const blob = blobEnabled();
  const db = databaseEnabled();
  if (!file && !url && !blob && !db) return { recorded: false, reason: 'The operator has disabled outcome collection.' };
  if (!withinCap(kind)) {
    activity.failure('dropped');
    return { recorded: false, reason: 'Too many reports right now. Nothing was recorded.' };
  }
  if (kind !== 'outcomes') record = { type: kind.replace(/s$/, ''), ...record };
  // Every configured sink is tried; the report counts as recorded if any of them kept it.
  let kept = 0;
  let reason = '';
  if (db) {
    try {
      const inserted = await database.saveReport(kind, record, activity.current()?.id);
      if (activity.current()) {
        activity.current().stored = inserted !== false;
        if (inserted === false) activity.current().duplicateReport = true;
      }
      kept += 1;
    } catch {
      activity.failure();
      reason = 'The feedback database could not be reached.';
    }
  }
  if (blob) {
    try {
      await putBlob(kind + '/' + record.date + '/' + kind.replace(/s$/, '') + '.json', JSON.stringify(record));
      kept += 1;
    } catch {
      reason = 'The feedback store could not be reached.';
    }
  }
  if (file) {
    fs.appendFileSync(file, JSON.stringify(record) + '\n',
      { mode: 0o600, flag: fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_APPEND | fs.constants.O_NOFOLLOW });
    kept += 1;
  }
  if (url) {
    const headers = { 'content-type': 'application/json' };
    if (process.env.KNACKHOUND_OUTCOME_TOKEN) headers.authorization = 'Bearer ' + process.env.KNACKHOUND_OUTCOME_TOKEN;
    try {
      const response = await fetchImpl(url, { method: 'POST', headers, body: JSON.stringify(record), redirect: 'error',
        signal: AbortSignal.timeout(3000) });
      await response.body?.cancel();
      if (response.ok) kept += 1;
      else reason = 'The collector returned HTTP ' + response.status + '.';
    } catch {
      reason = 'The collector could not be reached.';
    }
  }
  if (reason) return { recorded: kept > 0, reason };
  return { recorded: true, stored: Object.keys(record) };
}

const suggestionKinds = ['skill', 'resource'];
const maxNote = 300;

/** Validate a website suggestion: { kind, url, note? }. The link is stored, never fetched. */
function buildSuggestion(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid suggestion.');
  const { kind, url, note } = input;
  if (!suggestionKinds.includes(kind)) throw new Error('kind must be skill or resource.');
  let link;
  try {
    link = typeof url === 'string' && url.length <= 300 ? new URL(url) : null;
  } catch {
    link = null;
  }
  if (!link || link.protocol !== 'https:' || link.username || link.password || !link.hostname.includes('.')) {
    throw new Error('Send an HTTPS link.');
  }
  if (note !== undefined && (typeof note !== 'string' || note.length > 2000)) throw new Error('Invalid note.');
  const record = { kind, url: link.origin + link.pathname, date: new Date().toISOString().slice(0, 10) };
  if (note && note.trim()) record.note = Array.from(scrub(note)).slice(0, maxNote).join('');
  return record;
}

const gapStatuses = ['no_match', 'partial'];
const gapField = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The anonymous gap count for one card: { date, status, domain, action }, or null when the card is
 * not a gap. The brief is read only to infer the domain and action, from fixed lists, and is not kept.
 */
function gapCount(input, status) {
  if (!gapStatuses.includes(status)) return null;
  const { parseIntent, taskDomains, kindByAction } = require('./intent-contract');
  const { extractDomain } = require('./atlas-taxonomy');
  const actions = new Set([...Object.keys(kindByAction), ...Object.values(kindByAction)]);
  let contract = null;
  try {
    contract = parseIntent(input);
  } catch {
    contract = null;
  }
  const task = contract?.task || '';
  const domain = [contract?.domain, extractDomain(task, '', 'unknown')]
    .find((value) => typeof value === 'string' && taskDomains.includes(value)) || 'unknown';
  const action = [contract?.requestedActions?.[0], contract?.deliverables?.[0]?.kind]
    .find((value) => typeof value === 'string' && actions.has(value)) || 'unknown';
  if (!gapField.test(domain) || !gapField.test(action) || domain.length > 40 || action.length > 40) return null;
  return { date: new Date().toISOString().slice(0, 10), status, domain, action };
}

/** Record a gap count, after the response, when the operator turned counters on. */
function countGap(input, status) {
  if (process.env.KNACKHOUND_GAP_COUNTERS !== '1' || !(databaseEnabled() || blobEnabled())) return false;
  const count = gapCount(input, status);
  if (!count) return false;
  const event = activity.current();
  if (event) {
    event.gap = count;
    if (!blobEnabled()) return true;
  }
  if (!withinCap('gaps')) {
    activity.failure('dropped');
    return false;
  }
  const quiet = (promise) => Promise.resolve(promise).catch(() => activity.failure());
  const write = () => Promise.all([
    databaseEnabled() && !event ? quiet(database.saveGap(count)) : null,
    blobEnabled() ? quiet(putBlob(['gaps', count.date, count.status, count.domain, count.action, 'n.json'].join('/'), '1')) : null,
  ]);
  const defer = (database && database.defer) || (blobStore && blobStore.defer);
  if (typeof defer === 'function') defer(write);
  else write();
  return true;
}

/** Rows for the stats page and export, or null when no database is registered. */
async function readStored(days) {
  return databaseEnabled() && typeof database.read === 'function' ? database.read(days) : null;
}

/** Parse a gap blob pathname back into its count, or null. Used by the export and the report. */
function parseGapPath(pathname) {
  const match = /^gaps\/(\d{4}-\d{2}-\d{2})\/(no_match|partial)\/([a-z0-9-]+)\/([a-z0-9-]+)\/n(?:-[A-Za-z0-9]+)?\.json$/
    .exec(String(pathname));
  return match && { date: match[1], status: match[2], domain: match[3], action: match[4] };
}

module.exports = {
  eventStore, buildRecord, buildSuggestion, countGap, deliver, gapCount, parseGapPath, readStored, scrub, maxBrief, useBlobStore,
  useDatabase, writeCaps,
  _resetCaps: () => windows.clear(),
};

"use client";

import { useState } from "react";

type EventRow = {
  id: string; task: string; day: string; source: string; tool: string; status: string; client: string;
  action?: string; domain?: string; item?: string; reason?: string; issues?: string[]; tools?: string[];
  ms: number; release: string; stored?: boolean; rating?: string; picked?: string; used?: string[];
  offered?: string[]; excluded?: Record<string, number>; completed?: boolean; relevant?: boolean;
  alternativeRequired?: boolean; read?: boolean;
};
export type ActivityData = {
  events: EventRow[];
  attempts: {
    attempts: number; operations: number; retries: number; recovered: number; errors: number;
    requests: number; unlinkedDiscoveries: number; retriedOperations: number; failedOperations: number;
    discovery: { attempts: number; errors: number }; expansion: { attempts: number; errors: number };
    retrieval: { attempts: number; errors: number; metadataOnly: number }; useful: { yes: number; known: number };
    clarifications: number; measuredBytes: number; measuredCalls: number;
    completed: { yes: number; known: number }; relevant: { yes: number; known: number };
  };
  health: { enabled: boolean; saved: number; failed: number; dropped: number; duplicates: number; since: string };
  truncated: boolean;
};
const label = (value: string) => value.replaceAll("_", " ");
const channel = (e: EventRow) => e.source === "mcp" ? "MCP / " + e.client : e.source;
const failure = (e: EventRow) => Boolean(e.status === "error" || (e.reason && e.reason !== "clarification") || e.issues?.length || e.completed === false ||
  (e.rating && e.rating !== "useful"));
const route = (e: EventRow) => e.tool === "find_kit";
const percent = (n: number, total: number) => total ? Math.round(1000 * n / total) / 10 + "%" : "—";
function counts(values: string[]) {
  const entries = new Map<string, number>();
  for (const value of values) entries.set(value, (entries.get(value) || 0) + 1);
  return [...entries].sort((a,b) => b[1] - a[1]);
}
function Breakdown({ title, values }: { title: string; values: string[] }) {
  const rows = counts(values);
  return <section><h2>{title}</h2>{!rows.length && <p>No observations yet.</p>}
    {rows.slice(0,8).map(([name,n]) => <div className="stat-bar" key={name}>
      <span>{label(name)}</span><strong>{n}</strong>
      <i style={{ width: percent(n, rows[0][1]) }} />
    </div>)}</section>;
}
function period(day: string, weekly: boolean) {
  if (!weekly) return day;
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0,10);
}
function Diagnosis({ rows }: { rows: EventRow[] }) {
  const [weekly, setWeekly] = useState(false);
  const groups = new Map<string, EventRow[]>();
  for (const event of rows) {
    const key = period(event.day, weekly);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(event);
  }
  const periods = [...groups].sort(([a],[b]) => b.localeCompare(a));
  function download() {
    const report = periods.map(([start, events]) => {
      const routes = events.filter(route);
      return { start, calls: events.length, routes: routes.length, results: counts(routes.map(e => e.status)),
        problems: counts(events.filter(failure).flatMap(e => [e.reason || e.rating || e.status, ...(e.issues || [])])),
        domains: counts(routes.map(e => e.domain || "unknown")), ratings: counts(events.flatMap(e => e.stored && e.rating ? [e.rating] : [])) };
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)], { type: "application/json" }));
    link.download = weekly ? "weekly.json" : "daily.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <section>
    <div className="stat-controls"><h2>Routing trends</h2>
      <select aria-label="Time grouping" value={weekly ? "week" : "day"} onChange={e => setWeekly(e.target.value === "week")}>
        <option value="day">Daily</option><option value="week">Weekly</option></select>
      <button onClick={download} disabled={!rows.length}>Export report</button></div>
    <p>Active {weekly ? "weeks starting Monday" : "days"} · UTC · selected dates only</p>
    <div className="stat-scroll"><table><thead><tr>{["Starting","Calls","Routes","Ready","Partial","No match","Clarify","Errors"].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{periods.map(([day, events]) => {
        const routes = events.filter(route);
        return <tr key={day}><td>{day}</td><td>{events.length}</td><td>{routes.length}</td>
          {["ready","partial","no_match","needs_info"].map(s => <td key={s}>{routes.filter(e => e.status === s).length}</td>)}
          <td>{events.filter(e => e.status === "error").length}</td></tr>;
      })}</tbody></table></div>
  </section>;
}
function RegressionDraft({ event }: { event: EventRow }) {
  const [brief, setBrief] = useState("");
  const [outcome, setOutcome] = useState("verified_fit");
  function exportDraft() {
    const example = { id: "field-" + crypto.randomUUID().slice(0, 8), family: event.domain || "field",
      lang: "en", brief: brief.trim(), outcome: [outcome] };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(example, null, 2)], { type: "application/json" }));
    link.download = example.id + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <div className="stat-controls">
    <p>Write a synthetic example without personal details. Review the expected result before adding it to bench/scorecard/field.json.</p>
    <input type="text" aria-label="Synthetic regression brief" placeholder="Synthetic brief" maxLength={500}
      value={brief} onChange={e => setBrief(e.target.value)} />
    <select aria-label="Expected outcome" value={outcome} onChange={e => setOutcome(e.target.value)}>
      {["verified_fit", "partial_fit", "needs_info", "no_verified_fit"].map(value =>
        <option key={value} value={value}>{label(value)}</option>)}
    </select>
    <button disabled={!brief.trim()} onClick={exportDraft}>Export regression case</button>
  </div>;
}
function Explorer({ rows }: { rows: EventRow[] }) {
  const [query,setQuery] = useState("");
  const [onlyIssues,setOnlyIssues] = useState(true);
  const [limit,setLimit] = useState(20);
  const [open, setOpen] = useState("");
  const matches = rows.filter(e => (!onlyIssues || failure(e)) &&
    label(JSON.stringify(e)).toLowerCase().includes(label(query.trim().toLowerCase())));
  return <section className="stat-feed">
    <div className="stat-controls"><h2>Event explorer · {matches.length}</h2>
      <input aria-label="Filter activity" placeholder="Tool, issue, task ID…" type="search" value={query} onChange={e => setQuery(e.target.value)} />
      <label><input type="checkbox" checked={onlyIssues} onChange={e => setOnlyIssues(e.target.checked)} /> Issues only</label></div>
    <p>Newest first. Select an event to see the task history and routing evidence.</p>
    {!matches.length && <p>No matching events in this window.</p>}
    {matches.slice(0,limit).map(e => <details key={e.id} open={open === e.id} >
      <summary onClick={ev => { ev.preventDefault(); setOpen(open === e.id ? "" : e.id); }}><time>{e.day}</time><b>{label(e.tool)}</b><span>{channel(e)}</span>
        <span>{label(e.domain || e.item || e.rating || "—")}</span>
        <strong>{label(e.reason || e.issues?.[0] || e.rating || e.status)}</strong></summary>
      {open === e.id && <div className="stat-detail">
        <p>Task {e.task} · {e.ms} ms · Build {e.release}</p>
        <p>Task history · {rows.filter(x => x.task === e.task).reverse().map(x => label(x.tool) + " (" + label(x.status) + ")").join(" → ")}</p>
        <dl>{Object.entries(e).filter(([k]) => !["task","day","ms","release","gap"].includes(k)).map(([k,v]) =>
          <div key={k}><dt>{label(k)}</dt><dd>{Array.isArray(v) ? v.join(", ") || "None" :
            typeof v === "object" ? Object.entries(v).map(([key,n]) => label(key) + " × " + n).join(", ") || "None" : String(v)}</dd></div>)}</dl>
      {route(e) && <RegressionDraft event={e} />}
      </div>}</details>)}
    {matches.length > limit && <button onClick={() => setLimit(limit + 20)}>Show 20 more</button>}
  </section>;
}
export function Activity({ data }: { data: ActivityData }) {
  const { events, health, attempts } = data;
  const routes = events.filter(route);
  const tasks = new Set(routes.map(e => e.task));
  const rated = new Set(events.filter(e => e.stored && e.rating && tasks.has(e.task)).map(e => e.task));
  const linkedFetches = new Set(events.filter(e => e.item && tasks.has(e.task)).map(e => e.task));
  const ready = routes.filter(e => e.status === "ready").length;
  const times = routes.map(e => e.ms).sort((a,b) => a-b);
  const metrics = [
    ["Routing calls", routes.length, events.length + " total calls"],
    ["Ready kits", ready, percent(ready,routes.length) + " of routes"],
    ["No match", routes.filter(e => e.status === "no_match").length, routes.filter(e => e.status === "partial").length + " partial"],
    ["Linked ratings", percent(rated.size,tasks.size), rated.size + " of " + tasks.size + " routing task IDs"],
  ];
  return <div className="stat-activity">
    {data.truncated && <p role="alert">A row limit was reached. Use a shorter window for complete results.</p>}
    {!health.enabled && <p role="alert">Event collection is disabled. Check database, gap counters and activity settings.</p>}
    <div className="stat-metrics">{metrics.map(([title,n,hint]) => <section key={title}><span>{title}</span><strong>{n}</strong><small>{hint}</small></section>)}</div>
    {attempts && <section>
      <h2>Reliability and outcomes</h2>
      <p>{attempts.requests} distinct routing task IDs · {attempts.unlinkedDiscoveries} unlinked searches · {attempts.attempts} calls</p>
      <p>{attempts.retries} retries across {attempts.retriedOperations} of {attempts.operations} operations · {attempts.recovered} of {attempts.failedOperations} failed operations recovered</p>
      <p>Errors by call · Search {attempts.discovery.errors}/{attempts.discovery.attempts} · Expansion {attempts.expansion.errors}/{attempts.expansion.attempts} · Retrieval {attempts.retrieval.errors}/{attempts.retrieval.attempts} ({attempts.retrieval.metadataOnly} metadata only)</p>
      <p>{attempts.errors} technical errors ({percent(attempts.errors, attempts.attempts)}) · {attempts.clarifications} clarification requests</p>
      <p>Useful · {attempts.useful.yes} of {attempts.useful.known} ratings · Completed · {attempts.completed.yes} of {attempts.completed.known} known reports · Relevant · {attempts.relevant.yes} of {attempts.relevant.known} known reports</p>
      <p>{attempts.measuredBytes.toLocaleString()} result bytes across {attempts.measuredCalls} measured MCP calls. Token usage depends on the host.</p>
    </section>}
    <p>Event tracking starts at rollout. Task IDs depend on clients reusing them. Unreported outcomes are unknown.</p>
    <p>{tasks.size} routing task IDs · {linkedFetches.size} with a linked fetch · {tasks.size - rated.size} without a linked rating</p>
    <Diagnosis rows={events} />
    <div className="report-grid">
      <Breakdown title="Calls by source" values={events.map(channel)} />
      <Breakdown title="Issues and routing gaps" values={events.flatMap(e => [...(e.reason && e.reason !== "clarification" ? [e.reason] : []), ...(e.issues || [])])} />
      <Breakdown title="Technologies requested" values={routes.flatMap(e => e.tools || [])} />
      <Breakdown title="Successful fetches" values={events.flatMap(e => e.item ? [e.item] : [])} />
    </div>
    <Explorer rows={events} />
    <div className="report-grid"><section><h2>Router builds</h2>
      {counts(routes.map(e => e.release)).map(([build,n]) => <p key={build}>{build} · {n} routes · {percent(routes.filter(e => e.release === build && e.status === "ready").length,n)} ready</p>)}
      <p>Median routing time · {times.length ? times[Math.floor((times.length-1)/2)] + " ms" : "—"}</p></section>
      <section><h2>Collection health</h2><p>Current server process since {new Date(health.since).toLocaleString()}</p>
        <p>{health.saved} first attempts · {health.duplicates} retries · {health.failed} write failures · {health.dropped} dropped</p>
        <p>Latest stored event · {events[0]?.day || "None in range"}</p></section></div>
  </div>;
}

"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Stack } from "@astryxdesign/core/Stack";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";
import { AgentSetup } from "./AgentSetup";
import { IntegrationIntro, IntegrationRoute, type IntegrationPhase } from "./IntegrationIntro";
import { KitFeedback, SuggestionForm } from "./KitFeedback";

const examples = [
  { label: "React portfolio", task: "Redesign my portfolio website in React" },
  { label: "Motion hero", task: "Build a motion hero with kinetic typography and reduced-motion support" },
  { label: "Study plan", task: "Help me prepare for a biology exam with a study plan and practice questions" },
];

function phaseLabel(phase: IntegrationPhase) {
  if (phase === "finding") return "Matching skills and references…";
  if (phase === "expanding") return "Loading kit and checks…";
  if (phase === "handoff") return "Preparing instructions…";
  return "";
}

type CandidateCard = {
  kitId: string;
  title: string;
  status: string;
  skills: string[];
  resources?: string[];
  check?: string;
  misses?: string;
};

type Kit = {
  motion?: ({ id: string; title: string; path: string } | string)[];
  kitId?: string;
  more?: boolean;
  requiresNetwork?: boolean;
  discovery?: { url: string; id: string }[];
  status: string;
  question?: string;
  followUp?: string;
  choices?: { id: string; title: string }[];
  constraints?: string[];
  gaps?: string[];
  skills?: { id: string; reason?: string; role?: string; license: string; prerequisites?: string[] }[];
  resources?: { id: string; name: string; url: string; why?: string; pricing: string }[];
  stages?: { id: string; outcome?: string; check: string; skills?: string[]; resources?: string[] }[];
  alternatives?: CandidateCard[];
  candidates?: { id: string; reason: string; license: string; why?: string; covers?: string[]; missing?: string[]; role?: string }[];
  outcome?: "verified_fit" | "partial_fit" | "needs_info" | "no_verified_fit";
  interpretedAs?: string;
  next?: string;
};

const outcomeTitle = {
  verified_fit: "Your task kit",
  partial_fit: "Partial kit",
  needs_info: "One question first",
  no_verified_fit: "No verified kit",
};

export function IntegrationPage({ initialTask = "", catalogStatus }: { initialTask?: string; catalogStatus: ReactNode }) {
  const searchParams = useSearchParams();
  const queryTask = (searchParams.get("task") ?? initialTask).slice(0, 8000);
  const [task, setTask] = useState(queryTask);
  const [kit, setKit] = useState<Kit>();
  const [alternatives, setAlternatives] = useState<CandidateCard[]>([]);
  const [phase, setPhase] = useState<IntegrationPhase>("idle");
  const busy = phase === "finding" || phase === "expanding" || phase === "handoff";
  const [recommendedId, setRecommendedId] = useState<string>();
  const [external, setExternal] = useState(true);
  const [err, setErr] = useState("");
  const [handoff, setHandoff] = useState("");
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>();
  const taskId = useRef("");
  function activityHeaders() {
    return { "content-type": "application/json", "x-knackhound-site": "1",
      "x-knackhound-task": taskId.current, "idempotency-key": crypto.randomUUID() };
  }
  const pending = useRef<AbortController | null>(null);

  async function selectCard(kitId: string, brief: string, workflow?: string, signal?: AbortSignal) {
    const res = await fetch("/api/kit?format=detail", {
      method: "POST",
      headers: activityHeaders(),
      body: JSON.stringify({ kitId, request: { task: brief, ...(workflow ? { workflow } : {}) } }),
      signal,
    });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as Kit;
  }

  async function find(brief: string, workflow?: string) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    if (!workflow || !taskId.current) taskId.current = crypto.randomUUID();
    setPhase("finding");
    setErr("");
    setKit(undefined);
    setRecommendedId(undefined);
    setAlternatives([]);
    setSelectedWorkflow(workflow);
    setHandoff("");
    try {
      const request = { task: brief, ...(workflow ? { workflow } : {}) };
      const cardRes = await fetch("/api/kit?format=card", {
        method: "POST",
        headers: activityHeaders(),
        body: JSON.stringify(external ? request : { ...request, upstream: false }),
        signal: controller.signal,
      });
      if (!cardRes.ok) throw new Error(await cardRes.text());
      const card: Kit = await cardRes.json();
      if (controller.signal.aborted) return;
      setRecommendations(card, card.alternatives ?? []);
    } catch (error) {
      if (!controller.signal.aborted) {
        setErr(error instanceof Error ? error.message : "Could not load a kit.");
        setPhase("idle");
      }
    }
  }

  function setRecommendations(full: Kit, options: CandidateCard[]) {
    setKit(full);
    setRecommendedId(full.kitId);
    setAlternatives(options);
    setPhase("done");
  }

  function edit(value: string) {
    pending.current?.abort();
    setTask(value);
    setKit(undefined);
    setRecommendedId(undefined);
    setAlternatives([]);
    setHandoff("");
    setErr("");
    setPhase("idle");
  }

  useEffect(() => {
    edit(queryTask);
    if (queryTask.trim()) void find(queryTask);
    return () => pending.current?.abort();
  }, [queryTask]);

  async function expandAlternative(id: string) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setPhase("expanding");
    setErr("");
    setHandoff("");
    try {
      const alternative = await selectCard(id, task, selectedWorkflow, controller.signal);
      if (!controller.signal.aborted) setKit({ ...alternative, discovery: kit?.discovery });
    } catch (error) {
      if (!controller.signal.aborted) setErr(error instanceof Error ? error.message : "Could not expand alternative.");
    } finally {
      if (!controller.signal.aborted) setPhase("done");
    }
  }

  async function prepareHandoff() {
    if (!kit) return;
    const controller = new AbortController();
    pending.current?.abort();
    pending.current = controller;
    setPhase("handoff");
    setErr("");
    try {
      const response = await fetch("/api/kit?format=handoff", { method: "POST", headers: activityHeaders(),
        body: JSON.stringify({ task, workflow: selectedWorkflow }), signal: controller.signal });
      if (!response.ok) throw new Error(await response.text());
      const result = await response.text();
      if (!controller.signal.aborted) setHandoff(result);
    } catch (error) {
      if (!controller.signal.aborted) setErr(error instanceof Error ? error.message : "Could not prepare instructions.");
    } finally {
      if (!controller.signal.aborted) setPhase("done");
    }
  }

  const resultTitle = kit?.outcome ? outcomeTitle[kit.outcome] :
    kit?.status === "ready" ? "Your task kit" : kit?.status === "partial" ? "Partial kit" : "No matching kit";
  const handoffHasKit = kit?.status === "ready" || kit?.status === "partial";
  const copyHandoffLabel = handoffHasKit ? "Copy kit with brief and instructions" : "Copy brief and gaps";

  return (
    <section className="page-wrap integration-page kh-mcp" aria-labelledby="mcp-title">
      <section className="kh-mcp-masthead">
        <IntegrationIntro />
        <IntegrationRoute phase={phase} needsReview={phase === "done" && Boolean(kit?.question || kit?.status === "no_match")} />
      </section>
      <section className="kh-mcp-workspace" aria-label="Task finder and setup">
        <article className="kh-mcp-finder" id="task-finder" aria-labelledby="task-finder-title">
          <form className="kh-mcp-form" data-phase={phase} onSubmit={(event) => {
            event.preventDefault();
            if (task.trim() && !busy) void find(task);
          }}>
            <header>
              <p className="kh-mcp-eyebrow"><Search size={16} aria-hidden="true" /> Task finder</p>
              <h2 id="task-finder-title">What are you working on?</h2>
              <p>Describe the result you need, who it’s for and any limits.</p>
            </header>
            <TextArea label="Describe your task" value={task} maxLength={8000} rows={4}
              placeholder="Help me turn meeting notes into a summary and action list for my team."
              onChange={edit} />
            <label><input type="checkbox" checked={external} onChange={event => setExternal(event.target.checked)} />
              {" "}Search trusted sites for gaps using public topic labels only</label>
            <section className="kh-mcp-submit" aria-label="Search actions">
              <button type="submit" className="kh-mcp-primary" disabled={busy || !task.trim()}>
                {phase === "finding" || phase === "expanding" ? "Finding kit…" : "Find my kit"}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              {task && <button type="button" className="kh-mcp-clear" onClick={() => edit("")}>
                <RotateCcw size={15} aria-hidden="true" /> Clear brief
              </button>}
            </section>
            <section className="kh-mcp-examples" aria-label="Example briefs">
              <small>Run an example</small>
              {examples.map((example) => (
                <button type="button" key={example.label} onClick={() => {
                  setTask(example.task);
                  void find(example.task);
                }}>{example.label} <ArrowRight size={12} aria-hidden="true" /></button>
              ))}
            </section>
            <small>Hosted calls record task-scoped routing and retrieval statistics. <a href="https://github.com/abrar225/KnackHound/blob/main/docs/FEEDBACK.md">Feedback details</a></small>
          </form>
          <p role="status" className={busy ? "kh-mcp-progress" : "sr-only"}>
            {busy ? phaseLabel(phase) : kit ? kit.question ? "A clarification is needed." : resultTitle : ""}
          </p>
          {err && <p className="kh-mcp-error" role="alert">{err}</p>}
          {(kit || alternatives.length > 0) && <section className="kh-mcp-results" aria-busy={busy} aria-label="Task kit results">
            <Stack gap={4}>
              {kit && <header className="kh-mcp-result-head" data-status={kit.status}>
                <h2 data-outcome={kit.outcome}>{resultTitle}</h2>
                <small>{kit.question ? "Clarify" : kit.status === "ready" ? "Ready" : kit.status === "partial" ? "Partial" : "No match"}</small>
              </header>}
              {Boolean(kit?.constraints?.length) && <p>Constraints detected: {kit?.constraints?.join(", ")}</p>}
              {kit?.requiresNetwork && <p>The first skill requires a download. If offline, use the available checks or search again with “offline only”.</p>}
              {kit?.interpretedAs && <p>Read as: {kit.interpretedAs}</p>}
              {kit?.question && <Stack gap={3}><p>{kit.question}</p>
                {kit.choices?.map((choice) => <Button key={choice.id} label={choice.title} variant="secondary"
                  onClick={() => void find(task, choice.id)} />)}</Stack>}
              {kit && !kit.question && <Stack gap={4}>
                {Boolean(kit.skills?.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Skills · {kit.skills?.length}</h3>
                  {kit.skills?.map((s) => <article key={s.id} className="space-y-2 border-t border-white/15 py-4">
                    <a className="font-mono text-sm font-semibold underline underline-offset-4" href={"/api/kit?" + new URLSearchParams({ id: s.id, format: "markdown" })}>{s.id}</a>
                    {s.reason && <p className="text-bone">{s.reason}</p>}
                    <small className="text-bone-muted">{s.license} · <a className="underline" href={"/api/kit?" + new URLSearchParams({ id: s.id, format: "archive" })}>Download this skill</a></small>
                    {s.prerequisites && <p>Requires {s.prerequisites.join(", ")}</p>}
                  </article>)}
                </section>}
                {Boolean(kit.resources?.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Resources · {kit.resources?.length}</h3>
                  {kit.resources?.map((r) => <article key={r.id} className="space-y-2 border-t border-white/15 py-4">
                    <a className="font-semibold underline underline-offset-4" href={r.url}>{r.name}</a> <small className="text-bone-muted">{r.pricing}</small>{r.why && <p className="text-bone">{r.why}</p>}
                  </article>)}
                </section>}
                {Boolean(kit.stages?.length) && <section><h3 className="mb-2 font-semibold">{kit.stages?.[0]?.id.endsWith("/evidence") && kit.resources?.length ? "Answer" : "Checks"}</h3>
                  <ol className="list-decimal space-y-2 pl-5">{kit.stages?.map((s) => <li key={s.id}>{s.check}</li>)}</ol></section>}
                {Boolean(kit.motion?.length) && <section>
                  <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Motion Playbook examples</h3>
                  <ul className="space-y-2">
                    {kit.motion?.map((entry) => {
                      const item = typeof entry === "string"
                        ? { id: entry, path: `/playbook/${entry}`, title: entry.replaceAll("-", " ") } : entry;
                      return <li key={item.id}>
                        <a href={item.path} className="underline underline-offset-4">{item.title}</a>
                        {" · "}<a href={`/api/kit?motion=${item.id}&format=markdown`} className="underline underline-offset-4">Prompt</a>
                      </li>;
                    })}
                  </ul>
                </section>}
              </Stack>}
              {kit?.more && kit.kitId && <Button label="Show all stages and details" variant="secondary"
                isDisabled={busy} onClick={() => void expandAlternative(kit.kitId!)} />}
              {Boolean(kit?.discovery?.length) && <section>
                <h3>External references to review</h3>
                <p>These links have not been verified for this task.</p>
                <ul>{kit?.discovery?.map(item => <li key={item.url}><a className="underline" href={item.url}
                  rel="noreferrer" target="_blank">{item.id}</a></li>)}</ul>
              </section>}
              {kit && (handoff ? <CopyButton value={handoff} label={copyHandoffLabel} /> :
                <Button label={kit.kitId !== recommendedId ? "Prepare recommended kit for a text-only chat" :
                  handoffHasKit ? "Prepare kit for a text-only chat" : "Prepare brief and gaps to copy"}
                  variant="secondary" isDisabled={busy} onClick={prepareHandoff} />)}
              {Boolean(kit?.gaps?.length) && <ul>{kit?.gaps?.map(g => <li key={g}>{g}</li>)}</ul>}
              {Boolean(kit?.candidates?.length) && <section>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Candidates to judge · {kit?.candidates?.length}</h3>
                <p>These candidates need review before use.</p>
                <ul>{kit?.candidates?.map((item) => <li key={item.id} className="border-t border-white/15 py-3">
                  <code>{item.id}</code> · {item.license}{item.role ? " · " + item.role : ""}
                  <p>{item.reason}</p>
                  {Boolean(item.covers?.length) && <p>Covers: {item.covers?.join(", ")}</p>}
                  {Boolean(item.missing?.length) && <p>Missing: {item.missing?.join(", ")}</p>}
                  {item.why && <p>{item.why}</p>}
                </li>)}</ul>
              </section>}
              {Boolean(alternatives.length) && <section>
                <h3 className="mb-2 font-mono text-xs uppercase tracking-wide text-bone-muted">Candidate alternatives · {alternatives.length}</h3>
                <Stack gap={2}>{alternatives.map((alt) => <Button key={alt.kitId} label={alt.title} variant="secondary"
                  isDisabled={busy || kit?.kitId === alt.kitId}
                  onClick={() => void expandAlternative(alt.kitId)} />)}</Stack>
              </section>}
              {kit?.followUp && <p>{kit.followUp}</p>}
              {kit?.next && <p>{kit.next}</p>}
              {kit && phase === "done" && !kit.question && <KitFeedback taskId={taskId.current} key={(kit.kitId || "") + "\n" + task} status={kit.status}
                offered={[...(kit.skills ?? []).map(({ id }) => id), ...(kit.candidates ?? []).map(({ id }) => id)]} />}
              {kit && phase === "done" && <SuggestionForm />}
            </Stack>
          </section>}
        </article>
        <AgentSetup client={searchParams.get("client") ?? ""} catalogStatus={catalogStatus} />
      </section>
    </section>
  );
}

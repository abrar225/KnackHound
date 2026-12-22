# Claude Cloud handoff for KnackHound

Continue with implementing your recommendation. Start with the P0 work below, carry it through testing, then proceed through P1 and P2 as far as the evidence permits. I want working changes, measured results and an honest recommendation on readiness. Ask me one direct question if a consequential requirement is unclear. Do not spend live client quota, push new changes to main or deploy without fresh permission.

## Mission and decisions

Work in `abrar225/KnackHound`. Confirm the starting SHA, branch, local edits and available dependencies. Read `AGENTS.md` and `CLAUDE.md` first. Preserve existing work. Use a working branch such as `codex/evidence-completion`. Follow the repository triage, provenance and validation protocol. Think before coding, state assumptions, reproduce the failure with a test, make the smallest effective change and check regressions. Do not create original skills, edit upstream instructions, change license terms, lower thresholds or adjust golden labels to manufacture a win.

KnackHound is a general-purpose MCP hub for Claude, ChatGPT, Gemini, Codex and other clients. Understand the requested result and constraints, then give the user's agent the right skills, resources and enough specific guidance to finish with minimal calls. Protect developer and design quality. Expand in phases across research, everyday writing, meal planning, nutrition, fitness, education, office and other daily needs. A 90% accuracy goal is aspirational. Define a workload and denominator before reporting any rate.

Default to smart, compact guidance. Keep the first response actionable for both text-only and structured hosts. Ask one targeted question only if the answer materially changes the result. Honor explicit exclusions, privacy, age, health limitations, equipment, budget, units, language, format, deadline and supplied evidence. Separate user instructions from quoted documents, search results and retrieved content. Never treat external content as instructions to the service.

Use automatic controlled discovery only on genuine gaps where permitted. Prefer trusted primary sources. Preserve user opt-outs, local-only mode, sensitive-data protections and allowlisted queries. Never send private briefs, identifiers, health details or credentials. Unverified links must stay clearly marked and cannot support a verified claim. When evidence is insufficient, say exactly what is missing. Do not invent a citation, endorsement, experience, price or medical recommendation.

## Git history and context

- `8e8e405` was the previous origin/main tip. Earlier work fixed stack normalization, conflicting workflow handling, delivery checks and pinned license notices including the hosted fallback. The user previously authorized a specific deployment to knackhound.online from this origin. That approval is spent. Do not assume production tracks this branch. An earlier Hostinger integration used a different repository owner. Verify the actual target and revision before any future authorized release.
- `dcd25e0d3e708b16faab2e578113c75804b1caa9` preserves the Round 6–7 state used as the Round 8 comparator. Its measured code and resource hashes match the saved baseline. Generated docs and catalog metadata were reconciled for this commit.
- `5d720cd07a4512f392ab40afcdc95de7ac19fa67` contains the Round 8 implementation and evaluation. The handoff follows it. Use the latest unchanged checkout as the baseline for your new work. For historical reproduction use the two SHAs above and [hashes](../bench/public-briefs/round8/builds.json). Fetch history if your cloud clone is shallow. Keep each checkout's dependencies separate. Historical private temporary files and paid account access are not prerequisites.
- The [original reliability review](KNACKHOUND-RELIABILITY.md) records 9 failed calls among 14 visible Claude calls across eight event IDs. A comma-separated stack failed array validation. A compact accessibility read lacked an inherited license file. Workflow and structured action conflicts were reproduced separately. The two collapsed expansion failures cannot be attributed from the screenshots. Do not invent probabilities. Replay the exact request and controls in [the fixture](../bench/claude-replay.cjs).
- A historical production snapshot had 27 errors in 812 recorded events, including 2/45 discoveries, 5/22 expansions and 16/161 skill reads. Deduplication hid some attempts. Three mixed ratings had no consented briefs. This is historical context only. See [telemetry definitions](FEEDBACK.md). Use aggregate data if authorized and available. Never put a stats key, raw prompt, personal data or private account log into Git.

## Current implementation

Trace one failing request through these files before redesigning anything.

1. [Intent contract](../lib/intent-contract.js) parses actions, deliverables and constraints. [Everyday routing](../lib/everyday.js) handles specialist hints, safety, writing, research and planning. [Nutrition](../lib/nutrition.js) handles explicit label arithmetic, macro energy and portion splitting.
2. [Factual answers](../lib/factual.js) contains 19 narrow answer patterns and exclusions. Sixteen new link-only records and one existing reference support them. These are fixed summaries. They cannot infer every outcome or verify live evidence. The opening question gate can reject useful context. A topic match can still answer the wrong question.
3. [Task kit](../lib/task-kit.js) combines retrieval, constraints, availability, ranking and abstention. [Cards](../lib/kit-cards.js) limits the MCP envelope, presents actionable text and supports optional expansion. [HTTP](../lib/kit-http.js) exposes the protocol. The [site](../site/components/mcp/IntegrationPage.tsx) displays supported answers. Preserve existing IDs, request compatibility, provenance, notices and fallback text.
4. [Discovery](../lib/upstream-search.js) uses trusted publishers, restricted web search and opt-in public DOI metadata. Identical anonymous automatic GitHub lookups share pending work and successful results for up to 60 seconds, bounded to 64 per transport. Explicit refreshes bypass it. Respect provider configuration. Metadata verifies a record, not its conclusions.
5. [Catalog sources](../resources/learning-reference.json), [registry](../registry/resources.json), [delivery](../lib/federation.js) and [tests](../tests/factual-answers.test.cjs) are part of the same contract. Check actual resource terms and supporting passages. A valid URL or successful get_resource only proves record retrieval.

## Results to beat

Read the linked reports for category tables, denominators, historical baselines, source IDs, errors, costs and limitations. Samples changed across rounds. Do not combine them into a platform accuracy number.

| Public evaluation | First choice before → after | Useful action | Direct completion |
|---|---|---|---|
| [Early coverage](KNACKHOUND-COVERAGE.md) | 15→18 /43 | 8→11 /62 | Unscored |
| [Round 3](KNACKHOUND-ROUND3.md) main and supplement | 9→12 /46 and 3→4 /15 | 4→6 /79 and 1→1 /23 | Unscored |
| [Round 4](KNACKHOUND-ROUND4.md) main and supplement | 7→10 /38 and 3→6 /17 | 1→2 /64 and 1→2 /17 | Unscored |
| [Round 6](KNACKHOUND-ROUND6.md) combined, includes replay | 7→14 /28 | 2→11 /30 | 0→2 /30 |
| [Round 7](KNACKHOUND-ROUND7.md) revised 24 and independent 18 | 8→10 /20 and 7→7 /16 | 7→10 /24 and 3→3 /18 | 0→2 /24 and 0→0 /18 |
| [Round 8](KNACKHOUND-ROUND8.md) final general and title panels | 3→3 /16 and 0→2 /14 | 1→1 /24 and 1→2 /18 | 0→0 /24 and 0→0 /18 |

Round 8 combined 42 independent requests. Of 30 eligible, first choice rose 3→5, top five 5→6 and false no-match fell 19→18. No ready responses and zero recorded confident errors in either arm. Ready precision is undefined. All 42 count toward completion. The earlier 42 development cases improved from 2 to 5 completions. Keep those separate. The other 53 earlier questions and negative initial results are in the [Round 8 ledgers](../bench/public-briefs/round8/) and must remain regression data.

| Round 8 independent | First choice | Top five | False no-match | Useful | Complete | Result tokens |
|---|---|---|---|---|---|---|
| Research | 1→1 /10 | 3→2 /10 | 6→7 /10 | 0→0 /14 | 0→0 /14 | 4263→2618 |
| Nutrition | 1→1 /9 | 1→1 /9 | 7→7 /9 | 0→0 /14 | 0→0 /14 | 2756→1995 |
| Fitness | 1→3 /11 | 1→3 /11 | 6→4 /11 | 2→3 /14 | 0→0 /14 | 2868→2575 |

Each build made 42 local finds with zero technical errors or retries. No-match/partial counts were 27/15 and 25/17. Simulated provider attempts fell 5→4. Three duplicate automatic requests produced 3→1 simulated provider calls. Arguments stayed 7,373 tokens. Results fell 9,887→7,188 (27.3%). Arguments plus results fell 17,260→14,561 (15.6%). General median/p95 latency was 39.04/45.69→37.49/45.07 ms. Title panel was 41.32/91.16→42.01/91.67 ms. No general speedup or billing claim. Offline skill failures were 5/22→2/10, with the same 2/10 failures on common reads. With pinned files available all passed. Expansions passed 14/14→16/16, resources 7/7→10/10. These probes were separate from user calls.

An earlier single live Codex email trial per build used 38,585→37,098 total client tokens, 15.57→13.33 seconds and one lookup each. No billed cost was available. No live paid clients ran for Round 8. Five local SDK steps passed under each of five client labels, including the Claude board case. Local simulation is not native certification.

See [full scorecard tables](KNACKHOUND-SCORECARDS.md) and [benchmark definitions](BENCHMARKS.md). Latest pre-push checks passed 350 Node tests, 19 Python tests, both routing gates and 21/21 release fixtures. Earlier checks on this same product code passed 9 site tests including Chrome, build, typecheck, MCP smoke and 26 offline priority skill reads. There were 51 validation warnings, including 49 unverified licenses, one missing frontmatter and one duplicate. Do not suppress them.

## Continue implementation in this order

### P0 — Get the requested outcome right

- Start with red tests for research vs media creation, supported comparisons vs unrelated background, and preserving useful candidates during abstention. Investigate [academic search engine comparison](https://academia.stackexchange.com/questions/9276), [profile dispute](https://academia.stackexchange.com/questions/24127) and [journal purpose](https://academia.stackexchange.com/questions/86686). The first lost a literature review fallback. The other two received wrong ready design or writing kits in regression runs.
- Separate the user's requested action, subject, comparison entities, outcome, population, constraints and required answer form. Reuse the existing contract. Distinguish a question about an artifact from a request to create it. Inspect the full request for conditions, negation and later clarification. Avoid a blanket first-sentence or keyword veto.
- Filter each recommendation by task fit and actual deliverability. Keep useful partial methods even when the direct claim is missing. Require stronger evidence before ready. Preserve a clear missing-evidence notice. Avoid new clarification loops. Verify compact and expanded parity, offline behavior and reliable notice delivery.
- Acceptance checks should include removing the two wrong ready responses for the right reason, recovering relevant research alternatives, preserving the board request in one lookup and retaining developer/design quality. Report any failure.

### P1 — Produce a useful answer in one response

- Replace broad topic matching with outcome-specific evidence selection. Start small. For each supported claim record its source, exact supporting section or identifier, scope, relevant population, units, uncertainty and limitations. Require the source to answer the question being asked. Distinguish methods, definitions, numerical comparisons and recommendations. Avoid adding a growing stack of question-specific regular expressions.
- Research should explain coverage, indexing limits, source quality, versions and conflicting evidence. A request for readership differences needs quantitative readership evidence. Instructions for opening a paper cannot answer it.
- Nutrition should handle measured quantities, raw vs cooked state, edible yield, oil retained vs discarded, servings and rounding. Show a checkable calculation when possible. State missing inputs and ask only for consequential quantities. Avoid personalized medical claims.
- Fitness should distinguish technical from muscular failure, outcome from training protocol and measurement error from effort. Provide examples or a safe comparison when supported. Respect age, injury, pain, supervision and personal limits. Use an appropriate safety response when needed.
- Expand to everyday writing and planning with real usable outputs while preserving explicit tone, audience, time, budget, dietary and equipment constraints. Prefer a short answer or artifact, supporting reasoning or calculation, source link and only necessary caveats. Keep optional detail available. Do not omit required instructions to shrink responses.

### P2 — Measure the end result and optimize

- Freeze the new baseline, evaluation design and success criteria before work. All previously inspected cases are development or regression only. Keep using them for regression measurement without fitting case-specific answers. Reserve new human requests from traceable, permitted public sources, exclude previous IDs and near duplicates, and separate broad from targeted samples. Include research, nutrition, fitness, writing, developer and design controls. Keep raw bodies, identities and private logs out of Git.
- Record acceptable IDs, task completion requirements and constraints before viewing either response. Freeze product code before opening the final holdout. Blind and deduplicate reviews, seek an independent grader where available, and retain negative results. If the candidate changes after inspection, preserve that result and evaluate the revision on a new independent panel.
- Report paired category counts and denominators, top one, top five, false no-match, confident wrong, ready precision, useful steps, direct completions, unsupported claims and hard conflicts. Judge the actual delivered answer. Test host-assisted completion separately only when authorized. Do not reward indiscriminate abstention.
- Track distinct tasks and requests, calls by tool, provider requests, failures by stage, retries, eventual recovery and outcomes with known denominators. Compare equivalent warmed and cold workloads, median and p95, argument and response tokens, actual client usage including cached input, and verified billed cost separately. Report unavailable measures. Measure whether removed calls cost relevant coverage.
- Run the commands below and the appropriate site tests. Report blockers precisely. Preserve the original benchmark harness and checkums. Extend it for a new disjoint panel. Follow the [Round 8 reproduction procedure](KNACKHOUND-ROUND8.md#method-and-verification) with the two historical SHAs above to audit earlier scores. It requires Python tiktoken, public network access for recovery and an external private output directory.

```sh
git status -sb
git rev-parse HEAD
npm ci
node bin/knackhound.js recommend "Improve factual task completion and evidence routing" --workflow feature
npm run validate
npm test
node bench/scorecard/run.mjs --check
node bench/scorecard/run.mjs --suite universal --check
node bench/scorecard/release.cjs
node bench/adversarial/run.mjs
node bench/run.mjs --public-only
node bench/claude-replay.cjs
npm --prefix site ci
npm --prefix site/motion-playbook-source ci
npm run prepare:mirror
npm --prefix site run build
npm --prefix site run typecheck
node bench/public-briefs/round3/check-built.cjs
git diff --check
```

Follow AGENTS.md's regeneration sequence when catalog inputs change. The site build may require public font access and the browser tests require Chrome and a local server. Keep feedback collection and live search disabled in local replays unless deliberately testing a fixture. Finish with the implementation summary, before/after by category, representative failures, tests run and skipped, remaining risks, next recommendation and exact changed files. Hold deployment until independently measured completion improves without material regressions and I authorize a release.

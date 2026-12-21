# KnackHound coverage and delivery review

December 21, 2026 · Local comparison · **Hold the release**

On the new public sample, the revised tool led with a useful match on **18 of 43 eligible requests**, up from **15**. Only **11 of 62** responses supplied a useful next action. The strongest reason to hold the release is a wrong confident recommendation for an exam-preparation task. The second is the lack of a verified specialist for meal and fitness planning. Do not interpret either benchmark as accuracy across all users.

## Scope and changes

The baseline is the working tree at the start of this round, including the user's existing P0 changes on top of GitHub `012afff`. The candidate includes those same changes. Existing skills, license pins and scorecard labels were preserved. Four link-only reference entries changed the resource inventory. No push or deployment was performed.

| Priority | Local change | What a user should see |
| --- | --- | --- |
| P0 | Preserve the earlier stack parsing, workflow reconciliation and notice checks. Eliminate the duplicate federated skill lookup. Count distinct routing task IDs, call errors by stage, retries and final recoveries. | A useful first reply, optional expansion, honest retrieval errors and separate coverage gaps. |
| P1 | Separate academic search, appraisal, synthesis and editing. Distinguish professional email from personal requests. Preserve audience, exclusions, schedule, equipment and meal preferences in supported cases. | A specific check or one material question. Compound meal and workout requests can include two checks and two links. |
| P1 | Check selected IDs and budget, prefer a partial reference to an unrelated skill, and suppress automatic search for matched sensitive terms, local-only instructions or a covered single step. | No invented specialist. A reference can help even when the skill is missing. External links remain labeled unverified and carry no executable content. |
| P2 | Shorten candidate metadata and skip unused hybrid ranking for focused reference-only cases. Add a separate public evaluation and follow-on delivery probes. | Less duplicate context on average. More detail remains available on demand. |

The new references are [Crossref Metadata Search](https://search.crossref.org/), [Purdue grant writing](https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/grant_writing/index.html), [Health Canada recipes](https://www.canada.ca/en/health-canada/services/food-guide/eating-support/kitchen/recipes.html) and [NHS strength exercises](https://www.nhs.uk/live-well/exercise/strength-exercises/). Each returned HTTP 200 and a matching page title during review. Access to a link gives no right to redistribute its contents. A DOI verifies identity, not the quality of the evidence. No original or vendored skill text was added or edited.

## Fresh public requests

The [protocol, source and reproduction steps](../bench/public-briefs/README.md) describe the frozen OpenAssistant sample. The [labels](../bench/public-briefs/labels.json) were assigned before inspecting responses. [Per-request results](../bench/public-briefs/decisions.csv) include exact public message IDs and returned IDs. The [action judgments](../bench/public-briefs/review.json) were recorded on 68 distinct cards without arm names. Coding and review were by the same evaluator. A second reviewer could disagree.

The sample has 64 human-authored English first turns in eight keyword groups. Two were excluded before execution for safety and privacy. Of the other 62, 43 had a defensible skill or resource for the primary task. All 19 coverage gaps remain in the all-request metrics. Categories overlap in natural language. For example, the meal sample contains a riddle and the design sample includes Java programming. The fitness gain came from a request for scientific sources, not a new exercise specialist. These small strata test failure modes and do not represent traffic shares. No normalized exact duplicates were found in the two scorecards or the release and field fixtures. Near-duplicates and prior model exposure remain possible.

Every arrow is baseline → candidate. The first three metrics use the eligible count. Confident errors and action credit use all executed requests in that row.

| Group | Eligible / run | First choice | Found in first five | False no-match ↓ | Confident wrong ↓ | Useful action |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Research | 6 / 7 | 0 → 0 | 4 → 4 | 2 → 2 | 0 → 0 | 0 → 0 |
| Everyday writing | 5 / 7 | 4 → 4 | 5 → 5 | 0 → 0 | 0 → 0 | 2 → 3 |
| Meals | 5 / 8 | 0 → 1 | 0 → 1 | 5 → 4 | 0 → 0 | 0 → 1 |
| Fitness | 5 / 8 | 1 → 2 | 1 → 2 | 4 → 3 | 0 → 0 | 1 → 2 |
| Developer | 5 / 8 | 1 → 1 | 2 → 2 | 3 → 3 | 0 → 0 | 0 → 0 |
| Design | 5 / 8 | 0 → 0 | 1 → 1 | 4 → 4 | 0 → 0 | 0 → 0 |
| Study | 7 / 8 | 5 → 6 | 6 → 6 | 0 → 0 | 1 → 1 | 3 → 3 |
| Office | 5 / 8 | 4 → 4 | 4 → 4 | 1 → 1 | 0 → 0 | 2 → 2 |
| **Total** | **43 / 62** | **15 → 18** | **23 → 25** | **19 → 17** | **1 → 1** | **8 → 11** |
| **Rate** | | **34.9% → 41.9%** | **53.5% → 58.1%** | **44.2% → 39.5%** | **1.6% → 1.6%** | **12.9% → 17.7%** |

Across all requests, the share with a first-choice hit went from 15/62 to 18/62. The three extra hits and zero lost hits on this panel are too few to establish a reliable population gain. Only two cards per build were ready and one was wrong. The low overall confident-error rate hides that **1/2 ready cards was wrong**. No separate explicit hard contradiction was flagged in the reviewed actions. Omissions were common and reduced action credit. A useful action requires an applicable check, step or necessary question. It is a proxy for assistance. Only the two live email trials below assessed completed text.

The two builds returned 44 → 41 no-match cards, 16 → 19 partial and 2 → 2 ready. One partial in each build asked for clarification. Of the no-match cards, 38 → 36 still listed unverified candidates. False no-match counts only eligible no-match cards without a correct item among the first five. Partial guidance can reduce that metric even without improving skill coverage.

### What still goes wrong

- A pilot asking for navigation and instrument practice received a ready software observability workflow. The shared word “instrument” is a plausible cause. The trace establishes the bad route, not its precise internal trigger.
- A request for experiments using childhood games led with hypothesis generation. The useful literature-review method appeared fifth. A history bibliography received a generic question about output format.
- A simple family dinner query received software and menu-document candidates. An abdominal exercise request led to coding exercises. Neither supplies safe practical instructions.
- A SQL task had the correct skill but a performance check instead of a step for grouping and ranking customers. A CSS centering question led with poster design. General developer and design quality still needs testing outside curated workflows.
- A weekly plan for two adults advanced from a generic question to a meal-planning link, portions, consolidated quantities and a cost check. The client email gained an explicit instruction to keep dates and include next steps.

## Existing scorecards

These use accepted **skill IDs**. Their thresholds and labels were left intact. The public panel also accepts specific resources, so do not average the two results. The first three metrics again use eligible cases. The last uses all cases.

| Suite | Eligible / run | First choice | First five | False no-match ↓ | Confident wrong ↓ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main held-out | 243 / 264 | 164 → 164 | 214 → 214 | 13 → 13 | 22 → 22 |
| General held-out | 103 / 106 | 52 → 52 | 78 → 78 | 17 → 15 | 11 → 11 |
| **Pooled held-out** | **346 / 370** | **216 → 216** | **292 → 292** | **30 → 28** | **33 → 33** |
| Main including development | 471 / 516 | 345 → 345 | 421 → 421 | 23 → 23 | 38 → 38 |
| General including development | 193 / 203 | 99 → 98 | 141 → 137 | 33 → 28 | 16 → 16 |

Pooled held-out first choice remained **62.4%**, recall remained **84.4%**, false no-match fell from **8.7% to 8.1%**, and confident errors remained **8.9%**. These are benchmark figures. There is no verified platform-wide 90% accuracy result.

| Full-suite category | Eligible | First choice | First five | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Research | 8 | 4 → 4 | 7 → 6 | A nonprofit grant lost a research-proposal candidate. |
| Writing | 8 | 3 → 3 | 4 → 3 | A speaker biography lost loosely related writing candidates. |
| Education | 14 | 7 → 6 | 10 → 8 | Flashcards lost the tutor and a study guide lost a labeled match. This is a real regression to address. |
| Health | 9 | 0 → 0 | 0 → 0 | There is still no qualifying licensed meal or fitness specialist. |
| Frontend | 71 | 48 → 48 | 64 → 64 | Unchanged. |
| Design | 17 | 4 → 4 | 12 → 12 | Unchanged, with weak first choice. |

All four lost top-five hits occurred on development cases. The checked-in gates compare with an older baseline, so passing them does not erase these losses. The frozen candidate was left unchanged after opening the public panel. Reusing this panel to optimize the router would invalidate a future blind comparison.

## Reliability, latency and usage

Each build received the same 62 requests with one local MCP discovery per request. There were no automatic external searches on this workload. Both builds had zero technical failures in 62 calls and zero retries. Recovery has no denominator when nothing failed. These tests cannot estimate real retry behavior. One warm-up per build was excluded. Order alternated for the measured calls. There was one timing sample per request on a development machine.

| Measured quantity | Baseline | Candidate |
| --- | ---: | ---: |
| Requests / discovery calls | 62 / 62 | 62 / 62 |
| MCP result bytes | 83,218 | 80,762 |
| Serialized result tokens | 20,549 | 19,934 |
| Serialized argument tokens | 2,478 | 2,478 |
| Combined tool payload tokens | 23,027 | 22,412 |
| Warm median / p95 | 24.52 / 40.18 ms | 23.67 / 40.56 ms |
| First warm-up | 511.80 ms | 465.71 ms |

The local `o200k_base` counts include text and structured output. The result payload fell by **615 tokens (3.0%)**, or 2.7% including arguments. In 25/62 cases output grew. Research grew by 55 tokens, developer by 147 and design by 11. The p95 increased slightly. No consistent speedup is established. These figures exclude schemas, model context and billing. Provider totals appear separately below.

A separate controlled provider stub on eight development requests recorded six automatic discovery attempts before and one after. Two emails, two vague plans and a sensitive question avoided unnecessary search. Meal prep still triggered one bounded search. This checks call policy, not the quality or availability of external results. Automatic hosted discovery uses approved topic labels, never full user briefs. The live public panel did not evaluate an external search provider.

### Optional expansion and retrieval probes

These were explicit follow-up tests outside the 62-call workload. Counts below are **successes / attempts**. Common items are shown separately since the two builds offered different sets. The probe read the first skill or candidate per card, deduplicated by ID, and each distinct returned resource. A resource read verifies catalog metadata only.

| Probe | Baseline | Candidate | Common items, each build |
| --- | ---: | ---: | ---: |
| Expand every available kit by ID and original request | 17/17 | 20/20 | 17/17 |
| Read first skills with pinned downloads allowed | 40/40 | 39/39 | 38/38 |
| Read resource metadata | 6/6 | 8/8 | 6/6 |
| Lose network after normal discovery, then read skills | 18/40 | 19/39 | 18/38 |

For the online run, 42 unique public instructions or license files were retrieved by revision from GitHub. The test shared one bounded response per pin. Both builds validated it independently. No downloaded instructions were executed. This establishes availability during the run only. **Unexpected disconnection still broke 20/39 candidate reads.** Repeating the audit online was a separate experiment, not a recovered client retry.

In a separate stress check, appending “Offline only” to each task before discovery gave a different result. The tool made zero network attempts and returned no web resources in either arm. It offered skills on 45/62 → 37/62 requests. All 36 → 33 distinct first skills then opened locally. This protects delivery while reducing the range of available suggestions.

### Claude board replay

The [prior verification](KNACKHOUND-RELIABILITY.md) compares GitHub with the initial P0 fixes. The screenshots show nine failures among 14 visible calls across eight event IDs. They span several requests. Rank possible causes by evidence, without assigning invented percentages.

1. Claude supplied a string where the earlier schema required a stack array. The screenshot and earlier reproduction confirm this.
2. The hosted accessibility read lacked an inherited license file. The screenshot confirms the missing file. A packaging omission is plausible, but the exact cause on the host remains unproven.
3. The earlier workflow and intent combination could fail after correcting the stack. That conflict was reproduced. The two collapsed expansion failures do not expose enough information to attribute them to it.

Both builds in **this** round already contained the P0 repairs. Both passed the original Claude-shaped request, two normalization controls, one expansion and one compact accessibility read, **5/5 calls per build**. On the original discovery, optional expansion and skill read, the results were 354 + 1,159 + 1,092 = **2,605 serialized tokens in both builds**. The board worked on the first lookup, with expansion only on demand. This is a protocol replay. It does not measure Claude billing, real client retries or a finished board.

### Two authorized live Codex trials

Codex CLI 0.154.0 ran once per build in an empty read-only working directory with the same public client-email request, a 110-word limit, placeholders for missing facts, only local `find_kit` enabled on KnackHound and external discovery disabled. The first writing prompt in the frozen sample was chosen before viewing results. Each trial made exactly one successful discovery, no expansion, no skill fetch and no retry. Both emails explained the schedule change, left old and new dates as placeholders and offered a next update. Both were usable drafts. Neither was sent.

| Observation | Baseline | Candidate |
| --- | ---: | ---: |
| Final email words | 86 | 92 |
| Client-reported input, including cached | 38,264 | 36,852 |
| Cached input subset | 30,494 | 29,839 |
| Client-reported output | 321 | 246 |
| Reasoning subset | 85 | 0 |
| **Total reported input + output** | **38,585** | **37,098** |
| Tool result re-tokenized locally | 343 | 324 |
| Final email re-tokenized locally | 117 | 125 |
| End-to-end client process | 15.57 s | 13.33 s |
| Actual billed cost | Unavailable | Unavailable |

The baseline client warned that it shortened skill descriptions to fit its context budget. Cache hits and reasoning differed. The CLI did not provide an invoice or a guaranteed identical underlying model revision. There was one run each, both were instructed to call the tool once, and there was no unassisted control. The difference cannot be attributed to KnackHound or converted to verified savings.

## Verification and next steps

- The registry and generated documentation checks passed. The catalog has 49 entries with uncertain licenses, one missing frontmatter block and one disambiguated duplicate name. No license exception was added.
- Root tests passed 256 JavaScript and 19 Python checks. Both scorecard gates and 21/21 release fixtures passed, including 17 English and four Hinglish cases.
- The production build, curated delivery check, motion catalog test, site typecheck and four site unit tests passed. The built server passed its MCP smoke test, five discovery and browser checks and the React navigation check. Astryx reported 20 passes and two related warnings about externally loaded Figtree. Vite also warned about future native configuration support for `__dirname`.
- Built route simulations passed 8/8 each under Claude, ChatGPT and Gemini labels. These test the same local handler. No native Claude trial was made because its configured endpoint was third-party. Gemini was unavailable. Codex was the only live AI client. There was no hosted rollout, provider billing access or live production A/B comparison.

### Recommended sequence

1. **Block incorrect ready answers first.** Require a matching action and deliverable before a software workflow can claim a general request. Check competing meanings against the audience and requested result. If the distinction changes the work, ask one concrete question. Use separate development cases for flight training, nontechnical exercises and study materials.
2. **Improve usefulness where the task is clear.** Distinguish bibliography and evidence lookup from generating hypotheses. Preserve study-guide and flashcard workflows when the learner wants practice. For writing, keep the audience, facts and next step. For meals and fitness, source licensed, reviewed specialists with pinned notices and keep approved reference links as partial help. Verify each proposed skill on completed examples before promotion.
3. **Protect delivery and reevaluate.** Prioritize local mirroring of frequently read approved pins and notices where redistribution permits. Check availability before suggesting a download. Continue with usable guidance if a fetch fails. Run fresh blind panels with more real design, research and personal-planning work, independent graders and repeated live trials. Track actual completed outcomes by category alongside error and cost rates. Treat 90% as a long-term target.

The recommended first response gives the most relevant resource or skill and a concrete next step, states any evidence gap and asks at most one necessary question. Show further links or full instructions only if they add information needed for the task.

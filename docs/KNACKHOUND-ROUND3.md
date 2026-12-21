# KnackHound round 3 · Local verification

December 21, 2026 · **Hold release.** Delivery improved. The main public sample gained three first choices, but only six of 79 responses included a useful action. Four of seven ready responses were wrong under the recorded rubric. The additional research audit lost one correct answer. Response tokens increased. These results cannot support a platform-wide accuracy or savings claim.

## What changed

Both arms include the prior local changes on top of GitHub revision `012afff`. The [previous review](KNACKHOUND-COVERAGE.md) describes that baseline. The candidate preserves the existing skills, source pins and legacy labels. Nothing was pushed or deployed.

| Priority | Change | What to expect |
| --- | --- | --- |
| P0 · Delivery | Prepare pinned instructions and notices for priority skills before the hosted build. Share concurrent downloads and retain up to 64 verified files in memory. Check the first skill for a network dependency. Filter web resources across offline workflows, alternatives and expansion. | Skip a network-dependent read when disconnected. Use the supplied check first. Expand only when necessary. See [delivery instructions](DELIVERY.md#disconnected-use). |
| P1 · Requirements | Give learning intent precedence over incidental technical terms. Distinguish evidence search, source checks and writing support. Recognize family meals, recipe ideas, activity planning and strength exercises. Preserve supported constraints and qualify partial help. | A usable check, a material question when the request is ambiguous, or an explicit gap. References alone do not establish a verified specialist. |
| P1 · Quality | Add targeted checks for SQL authoring, CSS alignment, API authorization, profiling and brand design. Use four new link-only references. | Match the requested output and verify the details against the source. Broad keyword matches still fail on some briefs. |
| P2 · Evaluation | Keep two separate public panels, blind the review to arm names, audit delivery apart from discovery and replay an explicit offline constraint. | [Protocol and source](../bench/public-briefs/round3/README.md), [main records](../bench/public-briefs/round3/decisions.csv) and [supplement](../bench/public-briefs/round3/focused/decisions.csv). |

The new references are [MedlinePlus exercise](https://medlineplus.gov/exerciseandphysicalfitness.html), [MedlinePlus recipes](https://medlineplus.gov/recipes/), [Purdue source evaluation](https://owl.purdue.edu/owl/research_and_citation/conducting_research/evaluating_sources_of_information/index.html) and [MDN centering](https://developer.mozilla.org/en-US/docs/Web/CSS/How_to/Layout_cookbook/Center_an_element). All four returned HTTP 200 at review. No instructions were authored or copied into the skills library. Mirrored bytes remain subject to the approved license, attribution and hash checks. External discovery was disabled for both arms. Unverified suggestions receive no benchmark credit.

## Fresh public requests

The main panel sampled 80 human prompts from [OpenAssistant OASST1](https://huggingface.co/datasets/OpenAssistant/oasst1) and ran 79 after excluding one instruction override. A supplementary sample of 24 ran 23 after removing a near duplicate of a previous request. No prompts were drawn from private feedback. Both arms used the same individual requests. Each category is a keyword group, so some requests are about a different subject. The supplement used narrower terms after inspection of the first sample and before inspecting outputs. Keep it separate.

**How to read the tables.** Each pair is baseline → candidate. First, top five and false misses use the eligible count, where a reviewer listed at least one acceptable skill or resource before seeing results. The first five distinct IDs come from skills, candidates, resources and then alternatives. A false miss is a no-match with no accepted ID in those five. Wrong and useful use all executed requests. Wrong means a ready result without an accepted primary item, or a hard conflict. Useful means a concrete step or necessary question that helps the task. It does not establish completion. No hard conflicts were marked on the original panels.

### Main sample

| Group | Run | Eligible | First | Top five | False misses | Wrong | Useful | Response tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Research | 10 | 9 | 1 → 1 | 3 → 3 | 6 → 6 | 0 → 0 | 1 → 1 | 2,882 → 2,944 |
| Writing | 10 | 2 | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 | 1 → 1 | 2,471 → 2,477 |
| Meals | 10 | 6 | 0 → 1 | 0 → 1 | 6 → 5 | 0 → 0 | 0 → 0 | 2,052 → 2,013 |
| Fitness | 10 | 6 | 1 → 1 | 2 → 2 | 4 → 4 | 0 → 0 | 1 → 1 | 3,213 → 3,237 |
| Developer | 10 | 5 | 1 → 1 | 1 → 1 | 2 → 2 | 2 → 2 | 0 → 0 | 4,066 → 4,110 |
| Design | 9 | 7 | 3 → 3 | 3 → 3 | 3 → 3 | 2 → 2 | 1 → 1 | 3,228 → 3,223 |
| Study | 10 | 6 | 0 → 2 | 1 → 3 | 5 → 3 | 0 → 0 | 0 → 2 | 3,577 → 3,647 |
| Office | 10 | 5 | 1 → 1 | 1 → 1 | 4 → 4 | 0 → 0 | 0 → 0 | 2,956 → 3,000 |
| **Total** | **79** | **46** | **9 → 12** | **13 → 16** | **30 → 27** | **4 → 4** | **4 → 6** | **24,445 → 24,651** |

First-choice accuracy rose from 19.6% to 26.1%. Top-five recall rose from 28.3% to 34.8%. False misses fell from 65.2% to 58.7%. Confident errors held at 5.1% of all requests and 57.1% of ready results. Useful guidance rose from 5.1% to 7.6%. A low-carbohydrate meal request gained a relevant reference without sufficient instructions. The two study gains supplied useful steps. No first-choice wins were lost here.

Of 79 requests, ready stayed at 7, partial rose from 4 to 8 and no-match fell from 68 to 64. No clarification was issued. Many no-match replies still showed candidates. A short list of names alone earned no action credit.

### Focused supplement

| Group | Run | Eligible | First | Top five | False misses | Wrong | Useful | Response tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Research | 6 | 5 | 1 → 0 | 2 → 1 | 3 → 2 | 0 → 0 | 0 → 0 | 1,964 → 2,094 |
| Writing | 5 | 3 | 2 → 2 | 2 → 2 | 1 → 1 | 0 → 0 | 1 → 1 | 1,567 → 1,555 |
| Meals | 6 | 3 | 0 → 1 | 0 → 1 | 3 → 2 | 0 → 0 | 0 → 0 | 1,096 → 1,169 |
| Fitness | 6 | 4 | 0 → 1 | 0 → 1 | 4 → 3 | 0 → 0 | 0 → 0 | 1,397 → 1,519 |
| **Total** | **23** | **15** | **3 → 4** | **4 → 5** | **11 → 8** | **0 → 0** | **1 → 1** | **6,024 → 6,337** |

Ready stayed at zero. Partial rose from 1 to 5 and no-match fell from 22 to 18. A partial answer can reduce the false-miss count without improving relevance. A request about understanding a difficult paper switched from deep reading to scientific writing (ID prefix `ad39f480`). The gain in the fitness group concerned language tone training. There is no demonstrated physical fitness gain here.

The four incorrect ready results on the main panel involved creating a prompt for SQL, Django input safety, a CAD macro and scalable web architecture. The routes over-weighted SQL optimization, web design and generic implementation. A relevant subject is insufficient when the requested deliverable differs. All four errors survived in both builds.

The public review used one evaluator who also implemented the changes. Labels can miss credible choices or credit a broad supporting method. The panels are small, filtered, English-only, drawn from 2023 and include noisy strata. They are useful stress tests. They cannot estimate the distribution of KnackHound customers. No prompt-specific fixes were made to improve these scores.

## Existing regression suites

| Suite | Eligible / total | First | Top five | False misses | Wrong / total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main, all splits | 471 / 516 | 345 → 345 | 421 → 421 | 23 → 22 | 38 → 38 |
| General, all splits | 193 / 203 | 98 → 103 | 137 → 142 | 28 → 28 | 16 → 16 |
| Test splits combined | 346 / 370 | 216 → 216 | 292 → 292 | 28 → 28 | 33 → 33 |

The legacy suites measure skill matches. General first choice rose from 50.8% to 53.4%. All five gains were on development cases. Education moved from 6 to 9 of 14, research from 4 to 5 of 8 and writing from 3 to 4 of 8. This recovered the four earlier top-five losses. Examples include a tutor for recall practice, grant background research and editing after a biography draft. These are supporting roles. The number of correct ready results did not increase. Frontend stayed at 48/71, design at 4/17 and health at 0/9. The existing test split remained at 62.4% first choice. These results are far from a demonstrated 90% overall.

## Reliability and efficiency

The earlier production snapshot had 27 technical errors in 812 recorded events. The three tools in the Claude screenshots accounted for 23 errors in 228 recorded events, including 16/161 skill reads, 5/22 expansions and 2/45 discoveries. Event deduplication hid some attempts. All three agent ratings were mixed and lacked consented briefs. No production comparison was run this round.

The screenshot shows an invalid stack shape and a missing on-demand license. The collapsed expansions have no visible cause. [Earlier reproduction](KNACKHOUND-RELIABILITY.md#claude-board-replay) also found redundant action and workflow handling. The two local builds already include those repairs. Each passed the five board checks, including two diagnostic controls. The original stack string succeeded in one find call with 354 result tokens. Optional expansion used 1,159 and the accessibility read 1,092 in each build.

| Local measure | Main before → after | Supplement before → after |
| --- | ---: | ---: |
| Requests / discovery calls | 79/79 → 79/79 | 23/23 → 23/23 |
| Discovery errors | 0/79 → 0/79 | 0/23 → 0/23 |
| Skill read failures, all distinct first IDs, network cut after lookup | 25/50 → 21/49 | 7/13 → 3/12 |
| Skill read failures, same IDs in both builds | 24/48 → 21/48 | 6/11 → 3/11 |
| Expansion failures | 0/11 → 0/15 | 0/1 → 0/5 |
| Resource metadata failures | 0/7 → 0/9 | 0/1 → 0/4 |
| Explicit offline requests offering skills | 51/79 → 56/79 | 12/23 → 15/23 |
| Explicit offline successful distinct reads | 43/43 → 43/43 | 11/11 → 12/12 |
| Explicit offline primary web links | 7 → 0 | 0 → 0 |
| Discovery argument tokens | 3,413 → 3,413 | 742 → 742 |
| Discovery result tokens | 24,445 → 24,651 | 6,024 → 6,337 |
| Combined tool payload tokens | 27,858 → 28,064 | 6,766 → 7,079 |
| Median warm discovery, ms | 23.26 → 24.88 | 22.74 → 22.13 |
| 95th percentile, ms | 41.29 → 42.10 | 39.96 → 38.55 |

No retries were issued by the harness. Recovery has no denominator. Probe calls above are deliberate extra tests outside normal discovery. All 21 and 3 failing candidate IDs in the disconnected probes had first-skill network warnings, across 23 and 3 cards. Excluding those warned IDs leaves 28/28 and 9/9 successful reads. This is a post-run diagnostic. Native client compliance is unknown. Resource reads check catalog metadata only.

The prepared local mirror raised the count with both instructions and notice hashes available from 935 to 980 of 2,824 routable community entries. Priority coverage rose from 9/25 to 25/25. Thirty new files included shared notices. A fresh hosted build starts with a different cache. Only the priority set is automatically prepared.

The tool returned 30,469 → 30,988 tokens across the two panels, **519 more (+1.7%)**. Serialized arguments were identical. Counts use o200k_base on MCP arguments and result JSON. Timing measures the warmed local handler with discovery disabled upstream. These figures omit transport overhead, model context, generation, retries by real clients and network latency. No model account was used. Total model usage and billed cost are unknown. There is no verified saving.

## Checks and limits

- Passed 265 JavaScript and 19 Python tests, four site tests, both scorecard gates and all 21 release cases. The motion catalog test, production build, type check and five production browser checks passed.
- The local production endpoint passed the MCP smoke test and board replay. The built route passed eight simulated checks each for Claude, ChatGPT and Gemini. No native or paid client was run. The [built delivery test](../bench/public-briefs/round3/check-built.cjs) read all 25 priority skills offline with notices and verified 47 distinct files in the build trace. A clean npm tarball with workspace dependencies passed the five board checks. Adding only those 47 pinned files to its empty mirror enabled all 25 full reads with zero fetch attempts.
- The explicit offline stress test exposed links on developer workflows in both arms. A shared resource filter fixed it. After that correction, all 204 original serialized MCP results matched the recorded runs byte for byte and all 719 existing candidate benchmark records were unchanged.
- Validation and generated documentation passed. The 51 warnings cover 49 unverified licenses, one missing frontmatter block and one disambiguated name. Astryx recorded 20 passes and two related warnings for external Figtree font loading. Vite warned about future support for `__dirname` in the motion configuration.
- No hosted build, live upstream search, paid client, model completion or billing comparison was attempted this round. Local tests cannot prove production reliability.

## Next decisions

1. **P0** Gate ready results on the requested operation and deliverable. Use independent development examples for cross-domain collisions. Ask one short question when the answer changes the route. Explain a missing match when the intent is clear.
2. **P1** Separate reading, finding, assessing and authoring evidence. Review licensed meal and exercise specialists with their notices and test whether suggested steps preserve every supplied constraint. Keep reference-only guidance partial when coverage is missing.
3. **P2** Retire these public panels for tuning. Use a newly sampled, independently labeled set with manual category checks. Require task-level outputs and compare complete usage, latency and invoices on the same permitted client workload before making cost claims.

# KnackHound round 4 · Accuracy, delivery and response size

**Hold the release.** All four previously identified confident errors now return qualified guidance. The paper-reading regression is fixed. Meal recommendations improved on fresh requests. Research and fitness still lack evidence of broader improvement. On 81 fresh requests the local MCP results used **4,063 fewer response tokens (16.2%)**. No push, deploy or paid client trial occurred.

## What changed for users

| Failure on the earlier public panel | Candidate behavior |
| --- | --- |
| SQL prompt creation selected optimization | Gives a schema, dialect and validation checklist. Limits the suggested SQL skill to query generation. |
| Django input protection selected site design | Recommends Django security and verification of parameterized access. |
| CAD automation selected generic implementation | Discloses missing coverage and asks for product and API verification. No invented CAD specialist or automatic external lookup. |
| Scalable website architecture selected screen design | Points to the system design reference and checks load, latency, storage and caching. |
| Understanding a paper switched to writing it | Restores deep reading and asks the agent to connect claims to passages and define unfamiliar terms. |

All four previous ready errors became partial. Three now lead with an accepted ID. CAD remains uncovered. These cases and older labels were deliberately used for development. In the [previous main sample](../bench/public-briefs/round3/decisions.csv), first choices moved from 12 to 20 of 46 and confident errors from 4 to 0 of 79. In the [previous supplement](../bench/public-briefs/round3/focused/decisions.csv), first choices rose from 4 to 10 of 15. Research recovered from 0 to 1 of 5. Three exercise requests improved, covering movement technique, a morning routine and recovery. Those replays cannot demonstrate generalization.

Meal guidance now recognizes individual recipes, time and cost limits and more exclusions. Fitness guidance separates strength, recovery and scheduling. Combined requests keep both activities when possible. Unsupported requirements remain gaps. Existing approved skills and link-only sources supply the references. No new third-party text, licenses or catalog pins were introduced. The build now prepares the existing deep-reading entry. The previous test expecting a completely empty recipe answer was replaced by a separate uncovered task and a stronger recipe check requiring a vegan constraint, a reference and no claimed skill.

Compact results omit an echoed brief for unknown single requests, shorten repetitive follow-ups and trim secondary descriptions on unverified no-match cards. The first rationale, license and coverage fields remain. The original request remains available to the host. A compact preview can omit detail, so a candidate still requires verification before use.

## Fresh, public requests

The [protocol, source, labels and evidence](../bench/public-briefs/round4/README.md) cover two disjoint OpenAssistant samples. The baseline is the previous local candidate including existing uncommitted work on top of `012afff`. Both builds used the same pins, mirror and prompts. The main panel was frozen before development. The supplement was screened for topic relevance before grading either arm. Neither panel was used to tune routing.

Pairs read **before → after**. First choice, top five and false misses use eligible requests with a preselected acceptable skill or resource. A false miss means no-match with no acceptable ID in the first five. Confident errors and useful actions use all requests. A confident error means ready with no accepted primary item or a hard contradiction. Usefulness requires a concrete step or necessary question. It does not prove a completed task.

### Main sample

| Keyword group | Run | Eligible | First | Top five | False misses | Confident errors | Useful steps | Response tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Research | 8 | 6 | 2 → 2 | 2 → 2 | 4 → 4 | 0 → 0 | 0 → 0 | 2,814 → 2,250 |
| Writing | 8 | 4 | 0 → 0 | 1 → 1 | 3 → 3 | 0 → 0 | 0 → 0 | 2,791 → 2,289 |
| Meals | 8 | 4 | 0 → 3 | 0 → 3 | 4 → 1 | 0 → 0 | 0 → 1 | 1,567 → 1,588 |
| Fitness | 8 | 5 | 1 → 1 | 1 → 1 | 4 → 4 | 0 → 0 | 0 → 0 | 2,473 → 1,986 |
| Developer | 8 | 4 | 0 → 0 | 0 → 0 | 3 → 3 | 1 → 1 | 0 → 0 | 3,131 → 2,548 |
| Design | 8 | 5 | 0 → 0 | 1 → 1 | 3 → 3 | 0 → 0 | 0 → 0 | 2,843 → 2,336 |
| Study | 8 | 5 | 1 → 1 | 1 → 1 | 4 → 4 | 0 → 0 | 1 → 1 | 2,763 → 2,214 |
| Office | 8 | 5 | 3 → 3 | 4 → 4 | 1 → 1 | 0 → 0 | 0 → 0 | 2,477 → 2,165 |
| **Total** | **64** | **38** | **7 → 10** | **10 → 13** | **26 → 23** | **1 → 1** | **1 → 2** | **20,859 → 17,376** |

First-choice accuracy rose from 18.4% to 26.3%. Top-five recall rose from 26.3% to 34.2%. False misses fell from 68.4% to 60.5%. The only ready response in either build gave generic performance checks for an algorithm explanation about the knapsack problem. This is one confident error in 64 requests and one in one ready result. Other outcomes were 56 → 52 no-match and 7 → 11 partial. No first-choice wins were lost.

### Supplement screened by topic

| Topic | Run | Eligible | First | Top five | False misses | Confident errors | Useful steps | Response tokens |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Research | 7 | 7 | 0 → 0 | 0 → 0 | 7 → 7 | 0 → 0 | 0 → 0 | 2,012 → 1,551 |
| Meals | 8 | 8 | 3 → 6 | 3 → 6 | 5 → 2 | 0 → 0 | 1 → 2 | 1,674 → 1,703 |
| Fitness | 2 | 2 | 0 → 0 | 0 → 0 | 2 → 2 | 0 → 0 | 0 → 0 | 560 → 412 |
| **Total** | **17** | **17** | **3 → 6** | **3 → 6** | **14 → 11** | **0 → 0** | **1 → 2** | **4,246 → 3,666** |

No ready recommendations occurred here. Partial results rose from 3 to 6 and no-match fell from 14 to 11. More recipe references helped discovery, but instructions still missed specifics such as grams, a missing appliance and a butter substitute. Requests about economic evidence, interpreting a transformer paper, walking and adapted stretching remained weak. A generic recipe link can also be inappropriate for a question about safety or a named chef's exact recipe.

Keyword strata are noisy. Running software accounted for several fitness hits in the main draw. The single implementer graded unlabeled cards against prewritten criteria. Both incomplete accepted-ID lists and broad supporting skills affect the estimates. The sample is small, filtered, English-only and drawn from 2023. Long-term platform accuracy and customer success cannot be inferred from these counts.

## Legacy regression checks

| Suite | Eligible / run | First | Top five | False misses | Confident errors |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main | 471 / 516 | 345 → 346 | 421 → 422 | 22 → 22 | 38 → 37 |
| General | 193 / 203 | 103 → 104 | 142 → 143 | 28 → 28 | 16 → 15 |
| Combined existing test splits | 346 / 370 | 216 → 218 | 292 → 294 | 28 → 28 | 33 → 31 |

The gains came from recognizing access-control review and interview preparation. The legacy suites measure skill matches. Frontend held at 48/71, design at 4/17 and health at 0/9. Recipe references have no specialist-skill credit. Exposure to previous failures means the old splits are regression checks only.

## Local reliability and efficiency

| Measurement | Main before → after | Supplement before → after |
| --- | ---: | ---: |
| Requests / discovery calls | 64/64 → 64/64 | 17/17 → 17/17 |
| Discovery errors | 0/64 → 0/64 | 0/17 → 0/17 |
| Kit expansion failures | 0/7 → 0/11 | 0/3 → 0/6 |
| Resource metadata failures | 0/4 → 0/4 | 0/2 → 0/2 |
| First-skill read failures with network cut after discovery | 24/48 → 23/47 | 2/7 → 2/6 |
| Failures on identical first-skill IDs | 23/47 → 23/47 | 2/6 → 2/6 |
| Explicit offline read failures | 0/49 → 0/49 | 0/7 → 0/6 |
| Argument tokens | 2,572 → 2,572 | 492 → 492 |
| Result tokens | 20,859 → 17,376 | 4,246 → 3,666 |
| Combined payload tokens | 23,431 → 19,948 | 4,738 → 4,158 |
| Median latency, ms | 25.83 → 25.23 | 22.91 → 23.15 |
| 95th percentile, ms | 46.00 → 44.43 | 41.36 → 42.60 |

The 81 fresh lookups in each arm used zero retries. Recovery has no denominator. The extra read probes deliberately tried network-dependent IDs without connectivity. All failures carried a network warning. Explicit offline searches emitted zero resource links and zero network attempts. No improvement in disconnected reliability was measured on identical IDs. Resource probes read metadata only.

Serialized MCP result tokens totaled 25,105 → 21,042. Including 3,064 argument tokens per arm, the combined payload fell from 28,169 to 24,106 (14.4%). The two meal groups together used 50 more result tokens to deliver more references. Other categories accounted for the overall reduction. Measurements use o200k_base on JSON, with warm local handlers and external discovery disabled. Single-run timing differences are small. Full model context, generated answers, network variance, actual account usage and billed costs are unknown. No monetary savings claim follows.

## Verification and next steps

- Passed 281 JavaScript, 19 Python and four site tests, both routing gates, 21 release fixtures, the motion catalog test, type check and production build. Generated docs and validation passed with 49 unverified licenses, one missing frontmatter block and one disambiguated name. Astryx reported two Figtree warnings with 20 passes. Vite warned about future support for __dirname.
- Five browser checks passed after rebuilding with a matching loopback canonical origin. The local Claude replay passed 5/5 on both builds. The original stack string worked on the first call, using 354 result tokens in each. The optional expansion and accessibility reads used 1,159 and 1,092 respectively. The built handler passed eight simulated checks per client for Claude, ChatGPT and Gemini, plus 26 offline priority reads with notices across 49 verified build files.
- A repeat produced identical serialized MCP results for all 162 fresh and 204 historical responses. No native client, paid model, hosted build or live upstream search ran this round.
- Next, require the recommended action to match the user’s requested operation before returning ready. Distinguish explaining a concept from optimizing an implementation. Evaluate evidence retrieval and physical activity guidance on a larger, independently screened panel. Check finished task outputs and preserve exact constraints before pursuing further compression.

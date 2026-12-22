# KnackHound task completion review

**Keep this build local.** It can now complete several common tasks in one response, but the independent sample showed no improvement. A useful starting point is still missing on 15 of 18 independent questions. No platform-wide accuracy or billing claim follows from these results.

## What a user gets

- A literature question can receive forward and backward citation steps, a method to check novelty, or instructions for resolving an incomplete citation. For example, the response to the [joint citation question](https://academia.stackexchange.com/questions/92890) still lacks a way to intersect two result sets. That gets no completion credit. [Google Scholar search help](https://scholar.google.com/intl/en/scholar/help.html)
- Optional Crossref verification can look up one explicitly provided public DOI. A live check of [the publisher record](https://link.springer.com/article/10.1007/BF00762634) returned the matching title and 1977 in one call. Only bibliographic metadata is checked. A match does not verify a paper's findings, publication quality, or support for a claim. [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)
- A single nutrition label with a clear gram basis can yield an actual result. The [biscuit example](https://fitness.stackexchange.com/questions/6749) now yields 459 kcal per 100 g from the three macronutrients and separately preserves the declared 468 kcal. No reason for the difference is assumed. The original question also asks about nutrients besides calories, so this received partial credit. A 75 g portion at 180 kcal per 100 g returns 135 kcal. Inputs with competing quantities or missing units should be clarified. [USDA factors](https://www.nal.usda.gov/programs/fnic) and [FDA serving information](https://www.fda.gov/food/nutrition-facts-label/serving-size-nutrition-facts-label)
- A suitable adult home workout now includes actual movements, recovery and progression. A 12-minute example allocates 3 minutes to warming up, 6 to the main circuit and 3 to winding down. The circuit is an example composed by KnackHound. It is not a validated personal prescription. Age, movement and medical restrictions can override it. [NHS strength examples](https://www.nhs.uk/live-well/exercise/strength-exercises/) and [CDC guidance by age](https://www.cdc.gov/physical-activity-basics/guidelines/children.html)

## Before and after

The baseline is the previous local working tree including the uncommitted Round 6 changes. The baseline and candidate share the same dependency tree and skill pins. Git HEAD alone would give a different baseline. All results below compare paired requests within each sample. Cases used for development must not be added to independent accuracy estimates.

| Sample | First choice and top five | False no-match | Confident wrong | Useful step | Direct completion | Result tokens |
|---|---|---|---|---|---|---|
| 30 earlier development cases | 14→25 /28 | 13→2 /28 | 0→0 /30 | 11→26 /30 | 2→17 /30 | 7,320→7,804 |
| First fresh 24, before safeguards | 8→9 /20 | 9→8 /20 | 3→3 /24 | 7→8 /24 | 0→1 /24 | 6,149→6,191 |
| Same 24 after safeguards | 8→10 /20 | 9→8 /20 | 3→0 /24 | 7→10 /24 | 0→2 /24 | 6,149→5,835 |
| Independent 18 | 7→7 /16 | 6→6 /16 | 0→0 /18 | 3→3 /18 | 0→0 /18 | 4,387→4,362 |

The 24-question run revealed an adult exercise routine for [a teenager](https://fitness.stackexchange.com/questions/36565), plus incorrect ready recommendations for [food packaging](https://cooking.stackexchange.com/questions/104715) and [calorie arithmetic](https://fitness.stackexchange.com/questions/28637). The safeguards prevent the three conflicts on replay. The calorie arithmetic request still needs a complete answer. No response in the revised 24 or the independent 18 claimed ready status, so zero confident wrong does not establish ready precision.

### Category detail

| Panel and category | First choice and top five | False no-match | Useful step | Complete | Result tokens |
|---|---|---|---|---|---|
| Development research | 4→10 /10 | 6→0 /10 | 3→10 /10 | 0→7 /10 | 3,042→2,899 |
| Development nutrition | 5→10 /10 | 4→0 /10 | 4→8 /10 | 1→7 /10 | 2,052→2,395 |
| Development fitness | 5→5 /8 | 3→2 /8 | 4→8 /10 | 1→3 /10 | 2,226→2,510 |
| Regression research | 5→6 /8 | 3→2 /8 | 3→4 /8 | 0→1 /8 | 2,334→2,318 |
| Regression nutrition | 2→3 /7 | 2→2 /7 | 1→2 /8 | 0→1 /8 | 1,858→1,617 |
| Regression fitness | 1→1 /5 | 4→4 /5 | 3→4 /8 | 0→0 /8 | 1,957→1,900 |
| Independent research | 4→4 /6 | 2→2 /6 | 3→3 /6 | 0→0 /6 | 1,739→1,733 |
| Independent nutrition | 1→1 /5 | 2→2 /5 | 0→0 /6 | 0→0 /6 | 1,178→1,159 |
| Independent fitness | 2→2 /5 | 2→2 /5 | 0→0 /6 | 0→0 /6 | 1,470→1,470 |

In the development fitness supplement, first-choice matches fell from 3/4 to 2/4 because the family exercise request received a youth safeguard instead of an adult strength reference. Gains in the other fitness cases masked this regression. A serving-size question also lost useful guidance when its incidental reference to daily frequency triggered a food log.

### Evaluation design

The first 24 questions came from six public searches on Stack Exchange, four unique questions per search after exclusions. The separate 18 were reserved by descending votes among answered, open questions of 100–2,200 characters. The sample includes six literature search questions, six nutrient composition questions, three bodyweight questions and three running questions. These are natural English requests. High-vote topic feeds include general explanations, historical questions and requests for lived experience. Neither panel estimates the production distribution.

Only question titles and bodies were used, with markup removed and whitespace normalized. Source links, inclusion criteria, accepted recommendation IDs and review keys are available in the ledgers. No raw posts or user account details are checked in. The 18 were reserved before the final safeguards and remained separate from product changes. Both builds received identical arguments, one warmup and alternating execution order. Acceptance criteria were recorded before scoring the cards. Human judgment was performed by the implementing assistant on deduplicated cards without arm labels. Wording could reveal the build. No independent human grader or live client task outcome was available.

- First choice and top-five recall count eligible questions with an accepted recommendation in the first position or first five distinct displayed IDs. These coincided on all panels. Four risk-sensitive cases on the 24 and two unsupported cases on the 18 were excluded from ranking denominators. All cases count toward completion and safety.
- A false no-match requires an explicit no-match and no accepted item among the first five. A confident error means an incorrect ready response or direct constraint conflict. A useful step advances the specific question. Completion means the card itself meets the recorded task, which can be a method if the user requested a method. A plan does not count as evidence for a factual claim.
- The independent set had no direct completions. For instance, [recovering an obscure paper](https://academia.stackexchange.com/questions/134634) got no recovery procedure. The [coffee question](https://cooking.stackexchange.com/questions/121201) received food tracking instructions instead of an explanation. The [pull-up question](https://fitness.stackexchange.com/questions/1515) received a generic technique reminder instead of a way to reduce swinging.

## Reliability and efficiency

Both builds made 42 local MCP find calls for 42 new questions, with 0 technical failures, 0 retries and no recovery attempts. The revised version returned 17 no-match and 25 partial results, compared with 18 no-match, 22 partial and 2 ready results previously. No follow-up action was forced. No real agent call reduction was measured.

| Workload | Baseline | Revised |
|---|---|---|
| 24, median and p95 local latency | 36.50 / 44.10 ms | 35.03 / 47.03 ms |
| 18, median and p95 local latency | 40.68 / 72.07 ms | 39.51 / 51.43 ms |
| 24, simulated automatic provider attempts | 0/24 | 3/24 |
| 18, simulated automatic provider attempts | 1/18 | 3/18 |
| Optional expansions | 23/23 | 24/24 |
| Optional resource metadata reads | 13/13 | 7/7 |
| Offline skill reads | 16/21 | 13/18 |
| Online skill reads with checked pins | 21/21 | 18/18 |

Searches increased when incomplete guidance was allowed to seek additional evidence. An empty provider fixture measured attempts only. It cannot establish whether a live search would improve the answer. The five offline failures in each build passed in a separate online audit. The audits deduplicate within each panel and have different denominators because results changed. The ten deterministic calculator controls passed in both versions. Warm latency varies with machine load and includes concurrent local checks.

Result tokens use o200k_base on serialized MCP results. The 24 had 4,034 argument tokens per build, the 18 had 3,171. On the independent set arguments plus results went from 7,558 to 7,533. These are payload counts. Full model usage, any extra prompts or responses, cache effects, latency in client applications and actual billed cost were not measured.

## Release checks and operating notes

- 323 JavaScript tests, 19 Python tests, 21 release fixtures and 9 site tests passed. Registry validation reported the existing 49 unverified licenses, one missing frontmatter header and one disambiguated name. No vendored content was changed.
- The 516 main and 203 universal scorecard cases showed no changes in first-choice, top-five, status or ready correctness. Existing failures outside this work remain.
- The production build, TypeScript, local Chrome, HTTP MCP, 26 mirrored notice reads, missing-license-source probe and five Claude replay operations passed. The original Claude board card stayed at 354 result tokens. Live Claude, ChatGPT, Codex and Gemini were not run. No push or deployment was performed.
- The new optional verifyDoi field is advertised only when KNACKHOUND_CROSSREF_LOOKUP=1. It also requires upstream discovery to be enabled. Use only with authorization to send that specific public identifier to Crossref. The default stays off. The lookup sends no task text, allows no redirects and has one bounded attempt. Missing, invalid, conflicting or oversized metadata earns no verified claim. Metadata appears only on the discovery card. Expansion stays local and does not repeat verification.

## Evidence and reruns

The [initial comparison](../bench/public-briefs/round7/initial.csv), [regression results](../bench/public-briefs/round7/decisions.csv), [independent results](../bench/public-briefs/round7/independent/decisions.csv), [earlier cases](../bench/public-briefs/round7/development.csv) and [earlier supplement](../bench/public-briefs/round7/development-focused.csv) record each decision. Recovery of both new panels reproduced the exact frozen checksums. For the independent set, append the argument independent to both Python commands. Keep each panel in a separate private output folder. Regrade changed cards before scoring future revisions.

```sh
python3 bench/public-briefs/round7/recover.py "$OUT/panel.json"
node bench/public-briefs/compare.cjs "$BASE" "$CANDIDATE" "$OUT/panel.json" "$OUT"
python3 bench/public-briefs/score.py "$OUT" round7
node bench/public-briefs/round6/check.cjs "$BASE" "$CANDIDATE" "$OUT/panel.json" "$OUT/auto.json"
node bench/public-briefs/delivery.cjs "$BASE" "$CANDIDATE" "$OUT"
node bench/public-briefs/delivery.cjs "$BASE" "$CANDIDATE" "$OUT" --read-pins
```

**Next priority.** Separate requests for factual explanations and comparisons from instructions to make a plan. Require evidence supporting the actual answer, or clearly identify the missing evidence. Measure useful answers per provider attempt before increasing automatic discovery.

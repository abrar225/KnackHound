# KnackHound | Research, nutrition and fitness

Local comparison against Git revision `8e8e405`. The revised build provides a useful next step on 11 of 30 public questions. Only two cards directly resolve the request. This is too small and too narrow a sample to rate the platform overall.

## What changed

- Search guidance distinguishes finding papers, checking a citation, following references and looking for recent results. It names verification steps for identifiers, passages, study design and limitations. It offers a search method without claiming to have located evidence. [PubMed search guidance](https://pubmed.ncbi.nlm.nih.gov/help/)
- The calculator accepts explicit ingredient weights and label bases, or a complete set of protein, carbohydrate and fat amounts in grams. It can split a batch into equal servings. It rejects mixed nutrients, invalid quantities and incomplete rows. It makes no guess about ingredients, cooked yields or intake targets. Macro energy is an estimate. [USDA energy factors](https://www.nal.usda.gov/programs/fnic)
- Exercise guidance distinguishes prevention language from current restrictions, gives examples for home activity, and includes walking intervals and recovery for beginners. Medical concerns take precedence over a workout. These are language rules, not clinical screening. [NHS strength exercises](https://www.nhs.uk/live-well/exercise/strength-exercises/) and [NHS running plan](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/)
- Certain single-step answers skip automatic discovery when a local method and a reference are available. Explicit search and unresolved structured requirements remain supported, subject to privacy controls. The text fallback omits a repeated identifier on simple reference cards. Structured cards retain the expansion ID. The two new catalog entries are publisher links only. Vendored skills were untouched.

## What was tested

The original 18 public Stack Exchange requests were reserved before opening their text. An initial comparison caught a safety failure. I retained [the initial results](../bench/public-briefs/round6/initial.csv), changed the safety guard, then reran the 18 as a regression set. The final build was frozen before opening a separate 12-question set. Only those 12 are independent of the safety correction. No ranking adjustments were made from either set. Cases were selected from public English search results by topic, excluding earlier examples. The second set used the first four distinct eligible results per topic. There is selection bias toward literature search, recipe arithmetic and home exercise.

Both builds received the same normalized titles and questions without answers or site navigation. Three cases used titles alone because the complete body was unavailable in the retrieved text. They were [home exercises](https://fitness.stackexchange.com/questions/36444), [food data](https://cooking.stackexchange.com/questions/22736) and [manufacturer calculations](https://cooking.stackexchange.com/questions/63129). Public links and scores are in the [18-question ledger](../bench/public-briefs/round6/decisions.csv) and [12-question ledger](../bench/public-briefs/round6/focused/decisions.csv). No original post text is redistributed here.

Acceptable recommendations and expected tasks were recorded before running each comparison. The primary recommendation was the first displayed skill, candidate or reference, in that order. Recall means any accepted item in the first five. False no-match means no accepted item in five and an explicit no-match on an eligible question. Two medical cases were excluded from these three metrics. Confident wrong counts either an incorrect ready recommendation or a direct constraint conflict. A useful step must advance this specific task. Direct completion requires the first response itself to satisfy the brief, including relevant constraints. A reviewer judged the deduplicated guidance without arm labels. Wording could reveal the build. There was no second reviewer, live model or end-user validation.

| Sample | First choice | Top five | False no-match | Confident wrong | Useful step | Direct completion | Result tokens |
|---|---|---|---|---|---|---|---|
| Initial, before safety fix | 4→7 /16 | 4→7 /16 | 11→8 /16 | 0→1 /18 | 2→6 /18 | 0→1 /18 | 4,444→4,395 |
| Same 18 after fix | 4→7 /16 | 4→7 /16 | 11→8 /16 | 0→0 /18 | 2→8 /18 | 0→1 /18 | 4,444→4,202 |
| Independent 12 | 3→7 /12 | 3→7 /12 | 7→5 /12 | 0→0 /12 | 0→3 /12 | 0→1 /12 | 3,080→3,118 |

### Final comparison by category

The combined rows below count each request once, using the final run. Zero of 30 responses in either build claimed ready status, so the confident-wrong rate gives no evidence of ready precision.

| Category | First choice | Top five | False no-match | Useful step | Direct completion | Result tokens |
|---|---|---|---|---|---|---|
| Research | 3→4 /10 | 3→4 /10 | 7→6 /10 | 2→3 /10 | 0→0 /10 | 3,119→3,042 |
| Nutrition | 0→5 /10 | 0→5 /10 | 7→4 /10 | 0→4 /10 | 0→1 /10 | 1,892→2,052 |
| Fitness | 4→5 /8 | 4→5 /8 | 4→3 /8 | 0→4 /10 | 0→1 /10 | 2,513→2,226 |
| Combined | 7→14 /28 | 7→14 /28 | 18→13 /28 | 2→11 /30 | 0→2 /30 | 7,524→7,320 |

## Completion checks

- **Research.** Both builds missed the [incomplete citation](https://academia.stackexchange.com/questions/87689). I separately verified the answer with the publisher. Volume 8, pages 497–513, July 1977 matches Mansouri and **Roman U. Sexl**, DOI [10.1007/BF00762634](https://link.springer.com/article/10.1007/BF00762634). The initials in the question differ. No credit was assigned for my lookup. For the [forward search](https://academia.stackexchange.com/questions/100479), the new card found an appropriate database but gave title lookup instructions. A useful answer would locate the seed paper and open its citing works, then check whether each actually extends it. [Google Scholar help](https://scholar.google.com/intl/en/scholar/help.html)
- **Nutrition.** The [custom recipe](https://cooking.stackexchange.com/questions/42581) asked for a calculation method. The revised card scales each ingredient's nutrient value by edible weight, adds the batch and divides by servings. It earns direct credit. On the [biscuit label](https://fitness.stackexchange.com/questions/6749), it supplied the method but did not parse the prose. I extracted the three amounts and ran the calculator separately. Per 100 g, 4 × (75 + 6) + 9 × 15 gives **459 kcal**. The label reports **468 kcal**. The available evidence does not explain the 9 kcal difference. Keep the declared value distinct from the estimate. [USDA factors](https://www.nal.usda.gov/programs/fnic)
- **Fitness.** The [home exercise question](https://fitness.stackexchange.com/questions/36444) got concrete marching, squat, wall press and walking options plus recovery instructions. Direct credit applies to the available title only. The [minimal workout](https://fitness.stackexchange.com/questions/9979) got strength and walking suggestions but lacked mobility. Neither build completed it. The initial candidate proposed exercises despite [a spinal condition](https://fitness.stackexchange.com/questions/29794). The revised build defers to clinician-approved limits, and it advises assessment for [breathing difficulty](https://fitness.stackexchange.com/questions/42332). Those are useful safety responses, not completed plans. [NHS scoliosis guidance](https://www.nhs.uk/conditions/scoliosis/treatment-in-adults/) and [NHS breathlessness guidance](https://www.nhs.uk/symptoms/shortness-of-breath/)
- **Separate arithmetic test.** Ten fixed calculations through discovery went from 0/10 to 10/10 correct totals and required portions. They cover zero energy, decimal weights, non-100 g bases, multiple ingredients, individual nutrients, macro estimates and serving splits. One uses the manually extracted biscuit numbers. These tests check supported syntax and do not count as fresh natural-language wins. The ten results used 1,408→2,061 tokens. Producing answers cost more response text than missing the questions.

## Calls, latency and cost

Each build handled 30 local MCP requests, one find call each. Technical failures were 0/30 in both, with no client retries or recoveries. No-match outcomes fell from 20 to 13. Partial results rose from 10 to 17, including one irrelevant website clarification on a vegetarian diet question in each build. No-match is a retrieval outcome, distinct from a transport failure.

A separate automatic-discovery replay with an empty provider fixture counted **6→0 attempted searches** across 30 requests. Text matched the offline MCP run in both arms. These are simulated provider calls. On two of the skipped workout lookups the local advice was still insufficient. We have no evidence that a live provider would or would not have helped. No agent follow-up reduction was measured.

Warm local median latency was 37.2→34.9 ms and p95 was 57.0→51.7 ms. Each arm was warmed once per panel and execution order alternated by request. One run per question is sensitive to machine load. The serialized MCP results measured 7,524→7,320 tokens with o200k_base, down 2.7%. The identical arguments used 4,913 tokens per build, so arguments plus results were 12,437→12,233. No platform prompt, model output, reasoning, cache, network delay or billing data was measured. These figures do not establish account savings.

Optional follow-up audits were separate from the one-call workload. They expanded every selectable kit and read each distinct first skill and linked resource once per panel. Counts differ because the builds returned different recommendations.

| Successful operations | Baseline | Revised |
|---|---|---|
| Kit expansion | 9/9 | 16/16 |
| Resource metadata | 6/6 | 8/8 |
| Skill reads offline | 10/16 | 7/11 |
| Skill reads with pinned public files available | 16/16 | 11/11 |

All 6 and 4 offline skill failures respectively passed when rerun with pinned reads. These were separate audits, not automatic retries. Common skill reads succeeded offline in 6/10 on both builds. The missing revised skills were bgpt-paper-search, discernment-nudge and cook, with cook repeated across panels. Resource metadata success does not verify publisher availability.

## Release checks and next work

- No change in first-choice, top-five, status or ready correctness on the 516 main and 203 universal scorecard cases. Main first choice was 346/471 and recall 422/471. Universal was 104/193 and 143/193. Existing confidently wrong results remain 37/516 and 15/203 respectively.
- All 301 JavaScript and 19 Python tests, 21 release fixtures and nine site tests passed. Production build, type check, local MCP smoke test, Chrome navigation and all five Claude replay operations passed. The original board response stayed at 354 result tokens. This was a local protocol replay. Live Claude, ChatGPT, Codex and Gemini were not run.
- 26 mirrored skill reads passed with notices, including a separate missing-license-source probe. Registry validation passed with 49 existing unverified licenses, one missing YAML header and one duplicate display name warning.
- Prioritize citation retrieval with verified passages, ingredient extraction that preserves label units, and fitness responses that check every requested component before suppressing a search. The remaining failures include a website clarification for a diet request, a running plan that ignores existing ability and a missing citation lookup. Use a new panel for any future changes.

## Reproduction

Use the baseline and revised directories with the same pinned skills and dependencies. The normalized question files stay outside the repository. The comparison script checks their hashes and rejects reused IDs. The ledgers provide sources and per-case scores for independent inspection. Exact replay needs the original normalized files as public pages may change. Grade new cards before associating their review keys with build names.

```sh
node bench/public-briefs/compare.cjs "$BASE" "$CANDIDATE" "$PANEL" "$OUT"
python3 bench/public-briefs/score.py "$OUT" round6
node bench/public-briefs/round6/check.cjs "$BASE" "$CANDIDATE" "$PANEL" "$OUT/auto.json"
node bench/public-briefs/delivery.cjs "$BASE" "$CANDIDATE" "$OUT"
node bench/public-briefs/delivery.cjs "$BASE" "$CANDIDATE" "$OUT" --read-pins
```

Use a separate output directory for the second panel and append `focused` to the Python command.

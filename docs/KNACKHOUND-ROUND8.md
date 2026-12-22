# Factual answers and comparisons

**Keep this build local.** Shorter responses and a small improvement in fitness retrieval did not produce more complete answers on the final 42 public questions. In research, dropping irrelevant suggestions also removed one useful fallback. Neither the sample nor the routing scores measure platform-wide accuracy.

## What changed

- Nineteen narrowly scoped answers use 16 new link-only references and an existing nutrition reference. The source URL and limits travel with each answer in the first response. The interface labels the answer separately from workflow checks. These responses retain partial status because a reference cannot verify an entire workflow. No third-party skill text was changed.
- The question must contain the concepts needed for the comparison. Background details can disqualify a match. Multiple competing matches, missing sources, incompatible outputs, sensitive situations and source restrictions can prevent a direct answer. These are conservative text rules. They can still miss the purpose of a question.
- A supported answer skips skill ranking, automatic discovery and the expansion prompt. The expansion ID still works. Clear unsupported factual questions can return an evidence gap without speculative skills. Anonymous automatic GitHub searches with identical fixed public terms share concurrent work and cache successful responses for at most a minute, up to 64 entries per transport. Explicit refreshes bypass reuse. Authenticated web searches and DOI requests use separate paths. Discovery results stay unverified.
- The new records include [Scholar search help](https://scholar.google.com/intl/en/scholar/help.html), [the Library of Congress loan service](https://www.loc.gov/research-centers/services/interlibrary-loan/), [USDA cooking yields](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/retn/USDA_CookingYields_MeatPoultry02.pdf), [a comparison of resistance training loads](https://pubmed.ncbi.nlm.nih.gov/33433148/) and [a review of treadmill running](https://pubmed.ncbi.nlm.nih.gov/30847825/). Some records link to abstracts. The statements are fixed summaries, with no live evidence check per request. See [all references](../resources/learning-reference.json) and [the matching rules](../lib/factual.js).

## Final independent comparison

Both builds saw identical questions, one local MCP find call per request and no follow-up turns. Completion requires the response itself to meet the stated task, including the relevant evidence or limitations. A relevant link, a safety warning or an outline alone cannot earn completion. No question received full credit on either build. Only three candidate responses advanced the task even partially.

| Sample | First choice | Top five | False no-match | Confident wrong | Useful step | Complete | Result tokens |
|---|---|---|---|---|---|---|---|
| General | 3→3 /16 | 5→4 /16 | 7→8 /16 | 0→0 /24 | 1→1 /24 | 0→0 /24 | 5,631→4,581 |
| Topic terms in titles | 0→2 /14 | 0→2 /14 | 12→10 /14 | 0→0 /18 | 1→2 /18 | 0→0 /18 | 4,256→2,607 |
| Combined | 3→5 /30 | 5→6 /30 | 19→18 /30 | 0→0 /42 | 2→3 /42 | 0→0 /42 | 9,887→7,188 |

| Both samples by subject | First choice | Top five | False no-match | Useful step | Complete | Result tokens |
|---|---|---|---|---|---|---|
| Research | 1→1 /10 | 3→2 /10 | 6→7 /10 | 0→0 /14 | 0→0 /14 | 4,263→2,618 |
| Nutrition | 1→1 /9 | 1→1 /9 | 7→7 /9 | 0→0 /14 | 0→0 /14 | 2,756→1,995 |
| Fitness | 1→3 /11 | 1→3 /11 | 6→4 /11 | 2→3 /14 | 0→0 /14 | 2,868→2,575 |

First choice and top five count accepted IDs among the first one or five distinct displayed recommendations. Twelve of 42 questions had no predefined acceptable catalog item. These stay in completion, usefulness and safety. Across all 42, first-choice hits were 3→5 and top-five hits 5→6. False no-match requires an eligible request, an explicit no-match and no accepted top-five item. Confident wrong means an incorrect ready answer or direct constraint conflict. Neither build returned any ready cards here, so ready precision is undefined. Off-topic partial answers can still be wrong.

### Where the user still has to do the work

- [Search engine comparison](https://academia.stackexchange.com/questions/9276) lost a literature review option. The new abstention rule was too broad. Retain relevant research fallbacks while filtering unrelated candidates individually.
- [Open access readership](https://academia.stackexchange.com/questions/87184) received instructions for getting a paper. The request asked for quantitative readership evidence. Verify the requested outcome before attaching a factual answer.
- [Calories from cooking oil](https://cooking.stackexchange.com/questions/127870) still lacked a calculation that accounts for oil left behind. Numeric answers need explicit inputs, units, uncertainty and a worked calculation where defensible.
- [Treadmill versus outdoor speed](https://fitness.stackexchange.com/questions/15865) got a relevant effort comparison but no test for measurement errors. [Technical failure in lifting](https://fitness.stackexchange.com/questions/15308) got a review of muscle gains rather than an explanation of form. Both are retrieval hits. Neither is complete.

## Calls, delivery and cost

| Measurement | Baseline | Final |
|---|---|---|
| Requests / find calls / technical errors / retries | 42 / 42 / 0 / 0 | 42 / 42 / 0 / 0 |
| No-match / partial / ready | 27 / 15 / 0 | 25 / 17 / 0 |
| Input argument tokens | 7,373 | 7,373 |
| Serialized response tokens | 9,887 | 7,188 |
| Arguments plus responses | 17,260 | 14,561 |
| General median / p95, ms | 39.04 / 45.69 | 37.49 / 45.07 |
| Title sample median / p95, ms | 41.32 / 91.16 | 42.01 / 91.67 |
| Simulated automatic provider attempts | 5/42 | 4/42 |
| Optional expansion failures | 0/14 | 0/16 |
| Offline skill retrieval failures | 5/22 | 2/10 |
| Resource record retrieval failures | 0/7 | 0/10 |
| Skill failures with pinned public files available | 0/22 | 0/10 |

Response tokens fell 27.3%. Arguments plus responses fell 15.6%. Counts use o200k_base over serialized tool arguments and MCP results, including structured and text forms. Shorter output partly reflects omitted candidates. Full model tokens, live agent calls, end-user latency and actual billed cost were not measured. No billing reduction is established.

Local timings use alternating order, one warmup per build and nearest-rank percentiles. Timings above are from an isolated repeat after the site build. All result strings matched the initial run byte for byte. No material speed gain is established. Provider simulation used empty successful responses. A separate [repeated-query fixture](../bench/public-briefs/round8/repeated.cjs) produced the same discovery link with 3→1 provider calls for three automatic requests and 1→1 for explicit refresh.

Delivery probes were separate from the 42 calls. Each panel probes every expandable kit, each distinct first skill or candidate, and each distinct resource record. Recommendation mixes changed. Across the same ten skill checks, both builds failed two offline. All five baseline and both final offline failures succeeded on a separate run with pinned files available. This does not demonstrate automatic recovery. Resource lookup checks catalog delivery, not continued publisher availability.

## Development and regression evidence

Earlier Round 7 requests informed implementation. On those 42, completion rose from 2 to 5, including [finding jointly cited papers](https://academia.stackexchange.com/questions/61742), [getting an obscure article](https://academia.stackexchange.com/questions/134634) and [handling missing cooking state](https://cooking.stackexchange.com/questions/123297). [Per-question criteria and grades](../bench/public-briefs/round8/development.csv)

Three additional groups were run against the initial candidate. Two new mismatches involved unavailable access and a food safety question. The subsequent safeguards require support in the main question and apply exclusions across the whole brief. These groups became regression tests. They do not contribute to the final 42.

| Earlier sample | First choice before / initial / final | Confident wrong before / initial / final | Complete before / initial / final |
|---|---|---|---|
| General 24 | 2 / 2 / 3 of 17 | 0 / 1 / 0 | 0 / 0 / 0 |
| Comparison search 11 | 0 / 3 / 1 of 8 | 1 / 1 / 1 | 0 / 0 / 0 |
| Topic search 18 | 3 / 6 / 6 of 10 | 2 / 3 / 1 | 0 / 1 / 1 |

Two incorrect ready responses remain on replay. A [profile dispute](https://academia.stackexchange.com/questions/24127) was routed to design and a [question about journals](https://academia.stackexchange.com/questions/86686) to social writing. The one new completion compared [machines and free weights](https://fitness.stackexchange.com/questions/1711) using [a meta-analysis](https://pubmed.ncbi.nlm.nih.gov/34609100/).

## Method and verification

The baseline was the local working tree including earlier uncommitted changes. Git HEAD alone is different. [File hashes](../bench/public-briefs/round8/builds.json) identify the builds. All pairs used the same skill pins. The final samples were retrieved after the last product change. No product changes followed review of those samples.

The public Stack Exchange API supplied open, answered English questions in descending vote order, 100–2,200 characters after markup removal. All previously used IDs were excluded. General questions came four per tag from literature search, citations, nutrient composition, nutrition, running and strength training. The second sample used two per title query for Scholar, preprints, papers, calories, nutrients, protein, treadmill, weights and failure, with a related term also required in the title. These samples favor popular questions and are not representative of production volume. Earlier topic searches could match terms anywhere in the question. No answers or private user prompts were used.

Accepted IDs and criteria were recorded before scoring. The implementing assistant reviewed deduplicated guidance and recommendation IDs without arm labels. Wording could reveal the build. There was no independent human rating, observed end-user completion or paid client trial. [General ledger](../bench/public-briefs/round8/fresh/decisions.csv), [title ledger](../bench/public-briefs/round8/titles/decisions.csv), [measurements](../bench/public-briefs/round8/results.json) and [earlier ledgers](../bench/public-briefs/round8/) contain the audit trail. Public question text stays outside the repository.

- Passed 350 Node tests, 19 Python tests and 9 site tests including Chrome. Validation retained 51 warnings, including 49 unverified licenses, one missing frontmatter and one duplicate name.
- Both scorecards passed. No changes in top one, top five, resource hit, status or ready correctness on the 516 standard and 203 universal cases. All 21 release fixtures passed. Ten arithmetic fixtures passed on both builds.
- Site build, typecheck, MCP smoke check and 26 offline priority skill reads with notices passed. Five local MCP replay steps passed on each build for each of five client labels. The Claude board lookup remained 354 result tokens, with the same kit and successful accessibility read. These were SDK simulations. No live Claude, ChatGPT, Gemini, Codex or Cursor session was used.

For replay, supply an unchanged baseline root and a private output directory. Use fresh or titles for PANEL. The recovery script checks public IDs and the comparison refuses changed question checksums. Run the delivery command with --read-pins only for a separate network-enabled audit.

```sh
mkdir -p "$OUT/$PANEL"
python3 bench/public-briefs/round7/recover.py "$OUT/$PANEL.json" round8 "$PANEL"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/$PANEL.json" "$OUT/$PANEL"
python3 bench/public-briefs/score.py "$OUT/$PANEL" round8 "$PANEL"
node bench/public-briefs/round6/check.cjs "$BASE" . "$OUT/$PANEL.json" "$OUT/$PANEL/auto.json"
node bench/public-briefs/delivery.cjs "$BASE" . "$OUT/$PANEL"
node bench/public-briefs/round8/repeated.cjs "$BASE" .
```

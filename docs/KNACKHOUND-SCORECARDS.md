# KnackHound pre-push regression results

Measured at product commit `5d720cd`. These are routing and delivery checks. For direct completion see [Round 8](KNACKHOUND-ROUND8.md).

## Standard scorecard

| Slice | Briefs | Top-1 | Recall@5 | READY correct | False NO_MATCH ↓ | Confident wrong ↓ | READY precision | Correct abstain | Constraints |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| all | 516 | 73.5% | 89.6% | 44.2% | 4.7% | 7.2% | 84.9% | 91.1% | 100% |
| tune | 252 | 79.4% | 90.8% | 41.2% | 3.9% | 6.3% | 85.5% | 87.5% | 100% |
| test | 264 | 67.9% | 88.5% | 46.9% | 5.3% | 8% | 84.4% | 95.2% | 100% |
| infra | 67 | 71.6% | 91% | 55.2% | 0% | 10.4% | 84.1% | – | – |
| security | 38 | 73.7% | 84.2% | 26.3% | 7.9% | 5.3% | 83.3% | – | – |
| payments | 13 | 88.9% | 100% | 0% | 0% | 0% | – | 100% | – |
| ml | 28 | 78.6% | 85.7% | 17.9% | 10.7% | 3.6% | 83.3% | – | – |
| agents | 5 | 60% | 60% | 40% | 40% | 0% | 100% | – | – |
| mobile | 35 | 68.6% | 94.3% | 40% | 0% | 5.7% | 87.5% | – | – |
| frontend | 71 | 67.6% | 90.1% | 53.5% | 4.2% | 7% | 88.4% | – | – |
| backend | 29 | 75.9% | 100% | 51.7% | 0% | 3.4% | 93.8% | – | – |
| data | 27 | 92.6% | 100% | 40.7% | 0% | 0% | 100% | – | – |
| engineering | 67 | 67.2% | 82.1% | 49.3% | 14.9% | 3% | 94.3% | – | – |
| writing | 10 | 70% | 90% | 80% | 0% | 10% | 88.9% | – | – |
| content | 24 | 75% | 95.8% | 50% | 0% | 12.5% | 80% | – | 100% |
| media | 38 | 73.7% | 84.2% | 50% | 0% | 21.1% | 70.4% | – | – |
| office | 8 | 87.5% | 87.5% | 12.5% | 0% | 12.5% | 50% | – | – |
| automation | 7 | 85.7% | 85.7% | 0% | 14.3% | 0% | – | – | – |
| uncovered | 33 | – | – | – | – | 12.1% | 0% | 87.9% | – |
| everyday | 4 | 100% | 100% | 0% | 0% | 0% | – | – | – |
| out-of-scope | 8 | – | – | – | – | 0% | – | 100% | – |
| constraints | 4 | 75% | 100% | 75% | 0% | 0% | 100% | – | 100% |

Returned precision (top five) 53.9%. Items shown on no-fit briefs 2.6. Median card size 1088 bytes. Errors 0.

No regression against baseline (tolerance 1 points).

## Universal scorecard

| Slice | Briefs | Top-1 | Recall@5 | READY correct | False NO_MATCH ↓ | Confident wrong ↓ | READY precision | Correct abstain | Constraints | Useful@5 | Empty card ↓ |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| all | 203 | 53.9% | 74.1% | 11.4% | 14.5% | 7.4% | 59.5% | 100% | – | 74.1% | 0.5% |
| tune | 97 | 56.7% | 71.1% | 10% | 14.4% | 5.2% | 64.3% | 100% | – | 71.1% | 1% |
| test | 106 | 51.5% | 76.7% | 12.6% | 14.6% | 9.4% | 56.5% | 100% | – | 76.7% | 0% |
| careers | 18 | 66.7% | 94.4% | 0% | 5.6% | 0% | – | – | – | 94.4% | 0% |
| legal | 16 | 50% | 62.5% | 6.3% | 25% | 12.5% | 33.3% | – | – | 62.5% | 0% |
| finance | 14 | 57.1% | 64.3% | 0% | 21.4% | 14.3% | 0% | – | – | 64.3% | 0% |
| education | 14 | 64.3% | 78.6% | 0% | 21.4% | 0% | – | – | – | 78.6% | 0% |
| health | 9 | 0% | 0% | 0% | 0% | 0% | – | – | – | 0% | 11.1% |
| research | 8 | 62.5% | 87.5% | 0% | 12.5% | 0% | – | – | – | 87.5% | 0% |
| office | 19 | 68.4% | 100% | 15.8% | 0% | 0% | 100% | – | – | 100% | 0% |
| marketing | 13 | 53.8% | 76.9% | 46.2% | 7.7% | 15.4% | 75% | – | – | 76.9% | 0% |
| business | 13 | 61.5% | 92.3% | 15.4% | 0% | 7.7% | 66.7% | – | – | 92.3% | 0% |
| sales | 8 | 75% | 87.5% | 12.5% | 12.5% | 0% | 100% | – | – | 87.5% | 0% |
| 3d-games | 14 | 78.6% | 100% | 7.1% | 0% | 0% | 100% | – | – | 100% | 0% |
| agent-efficiency | 8 | 25% | 25% | 0% | 75% | 0% | – | – | – | 25% | 0% |
| media | 8 | 37.5% | 37.5% | 0% | 25% | 50% | 0% | – | – | 37.5% | 0% |
| design | 17 | 23.5% | 70.6% | 29.4% | 23.5% | 17.6% | 62.5% | – | – | 70.6% | 0% |
| writing | 8 | 50% | 50% | 25% | 25% | 12.5% | 66.7% | – | – | 50% | 0% |
| translation | 6 | 66.7% | 100% | 16.7% | 0% | 0% | 100% | – | – | 100% | 0% |
| universal-none | 10 | – | – | – | – | 0% | – | 100% | – | – | 0% |

Returned precision (top five) 39.1%. Items shown on no-fit briefs 1.3. Median card size 1037 bytes. Errors 0.
Coverage gaps (no routable skill matches the labels yet): meal-fitness.

No regression against baseline (tolerance 1 points).

## Release fixtures

```text
pass  design-trakify               verified_fit
pass  design-trakify-paraphrase    verified_fit
pass  design-dashboard-en          verified_fit
pass  design-dashboard-hinglish    verified_fit
pass  nodeploy-en                  no_verified_fit
pass  nodeploy-hinglish            no_verified_fit
pass  debug-en                     verified_fit
pass  debug-hinglish               verified_fit
pass  stripe-nextjs                no_verified_fit
pass  stripe-nextjs-paraphrase     no_verified_fit
pass  hydrogen-figma               no_verified_fit
pass  magnetic-css                 partial_fit
pass  magnetic-css-paraphrase      verified_fit
pass  vague-better                 needs_info
pass  vague-improve-this           needs_info
pass  vague-fix                    needs_info
pass  vague-hinglish               needs_info
pass  unsupported-godot            no_verified_fit
pass  free-poster                  verified_fit
pass  k8s-review                   verified_fit
pass  multistage-api               verified_fit

By family: ambiguous 4/4 · debug 2/2 · design 6/6 · feature 2/2 · infra 1/1 · motion 2/2 · multi-stage 1/1 · payments 2/2 · unsupported 1/1

By language: en 17/17 · hinglish 4/4

21/21 release fixtures pass.

```

## Open-world cases

```json
{"split":"all","briefs":32,"confidentWrong":1,"correctReady":9,"correctAbstain":22,"missedRequired":0,"shortlistRecall":"18/21"}

```

## Frozen public subset

```json
{
  "briefs": 80,
  "usableKit": {
    "count": 53,
    "total": 80,
    "percent": 66.25
  },
  "confidentWrong": {
    "count": 9,
    "total": 80,
    "percent": 11.25
  },
  "constraintAdherence": {
    "count": 69,
    "total": 80,
    "percent": 86.25
  },
  "toolAdherence": {
    "count": 45,
    "total": 55,
    "percent": 81.82
  },
  "budgetAdherence": {
    "count": 6,
    "total": 6,
    "percent": 100
  },
  "formatAdherence": {
    "count": 71,
    "total": 80,
    "percent": 88.75
  },
  "correctConfidence": {
    "count": 67,
    "total": 80,
    "percent": 83.75
  },
  "correctNoMatchOrPartial": {
    "count": 12,
    "total": 15,
    "percent": 80
  },
  "unnecessaryQuestion": {
    "count": 0,
    "total": 78,
    "percent": 0
  },
  "firstResponseBytes": {
    "samples": 80,
    "p50": 846,
    "p95": 1777,
    "max": 2187
  },
  "firstResponseEstimatedTokens": {
    "samples": 80,
    "p50": 212,
    "p95": 445,
    "max": 547
  },
  "responsesUnder2KiB": {
    "count": 79,
    "total": 80,
    "percent": 98.75
  },
  "firstUsableSkillMs": {
    "samples": 41,
    "p50": 5.865,
    "p95": 53.366,
    "max": 730.062
  },
  "firstUsableReferenceMs": {
    "samples": 52,
    "p50": 7.117,
    "p95": 60.213,
    "max": 730.062
  },
  "estimatedTokenMethod": "ceil(UTF-8 bytes / 4); tokenizer not part of this offline harness"
}
```

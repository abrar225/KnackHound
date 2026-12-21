# Round 3 public evaluation

See the [report](../../../docs/KNACKHOUND-ROUND3.md) and [original protocol](../README.md). The source is the [OpenAssistant OASST1 prompt archive](https://huggingface.co/datasets/OpenAssistant/oasst1/resolve/main/2023-04-12_oasst_prompts.messages.jsonl.gz) by the OpenAssistant contributors, Apache 2.0. Public message IDs in each CSV map back to that archive. Keep the original messages, raw responses and temporary review files outside version control.

## Design and limits

The main panel was frozen before implementation. It draws 10 reviewed English human root requests per keyword group. The sampler excludes IDs and normalized messages from the previous panel. The runner checks both existing scorecards for exact normalized overlap. This cannot rule out all semantic overlap. Once the candidate was frozen, inspection showed that the strata were noisy. For example, “running” can refer to running code. All such cases remain in their assigned groups. The second panel uses narrower terms for four groups, six requests each, chosen before comparing either build. It excludes both earlier panels. Report it separately because its selection followed inspection of the main prompts.

The main run excludes an instruction override. The supplement excludes a near-duplicate email request from an earlier evaluation. The [main labels](labels.json) and [focused labels](focused/labels.json) were assigned before reading either arm. No match was preselected for 33/79 and 8/23 respectively. These stay in the denominator for usefulness and confident errors. A missing label may reflect incomplete review. A suffix match can credit a general aid or a different approved copy of a skill. The labels are judgments about relevance, not an inventory of every possible answer.

The [main review](review.json) and [focused review](focused/review.json) cover 83 and 27 distinct cards, respectively. The reviewer saw IDs and proposed checks, questions or follow-ups without arm labels. Identical cards for the same request were graded once. The implementer also reviewed the results, so the text could reveal which arm supplied it. The action test requires an applicable step or necessary question for the requested task. A missing essential step can fail it. A hard conflict requires a direct contradiction. No hard conflicts were coded on the original requests. The separate offline stress test added an explicit constraint and found a shared defect. The subsequent shared filter fix was replayed against every original response. Only timing changed. Both panels are retired for future generalization claims.

## Repeat locally

Use Node 24, installed project dependencies, Python with tiktoken and a local o200k_base cache, and the downloaded archive as `$ARCHIVE`. Set `$OUT` to an empty private directory and `$BASE` to the pre-round working copy. The baseline contains uncommitted work on top of 012afff. A checkout of HEAD alone will produce different results.

The [manifest](manifest.json) identifies compared files and the shared skill and federation snapshots. To reconstruct the baseline from the evaluated candidate, use a separate disposable copy and apply the companion reverse patch there only. Omit the listed additional mirror files from that copy. The mirror name digest uses sorted filenames, one per line with a trailing newline. Full cache replication needs the original local files. A fresh checkout has different offline coverage. The patch restores comparison inputs only. It is not a rollback for the working directory.

```sh
mkdir -p "$OUT/focused"
python3 -B bench/public-briefs/round3/sample.py "$ARCHIVE" "$OUT/panel.json"
python3 -B bench/public-briefs/round3/focused.py "$ARCHIVE" "$OUT/panel.json" "$OUT/focus.json"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/panel.json" "$OUT"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/focus.json" "$OUT/focused"
python3 -B bench/public-briefs/score.py "$OUT" round3
python3 -B bench/public-briefs/score.py "$OUT/focused" round3 focused
for dir in "$OUT" "$OUT/focused"; do
  node bench/public-briefs/delivery.cjs "$BASE" . "$dir"
  node bench/public-briefs/round3/offline.cjs "$BASE" . "$dir"
done
```

The runner checks panel hashes, warms both arms, alternates order and disables upstream discovery. It invokes one MCP find_kit per request. Each run also replays the board fixture separately. Read and expansion probes use the first skill or candidate per request, deduplicated by ID, all distinct returned resources and each expandable primary kit. No external reads are allowed in the reported probes. The explicit offline audit appends “Offline only.” and uses the local card and delivery functions. It counts primary resource entries and tests each distinct first skill. A separate unit test covers alternatives and expanded stages.

[Main decisions](decisions.csv) and [supplementary decisions](focused/decisions.csv) preserve returned IDs, status, blinded review key and measured tokens per arm. [Main results](results.json) and [supplementary results](focused/results.json) preserve the measured runs, including latency, delivery, offline and warning counts. Timing will vary. Never reuse the recorded judgments for altered responses.

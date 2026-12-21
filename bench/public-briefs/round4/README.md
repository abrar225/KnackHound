# Round 4 · Public evaluation

[Results and interpretation](../../../docs/KNACKHOUND-ROUND4.md) · [Original evaluation protocol](../README.md)

The source is [OpenAssistant OASST1](https://huggingface.co/datasets/OpenAssistant/oasst1) by the OpenAssistant contributors, Apache 2.0. The [public archive](https://huggingface.co/datasets/OpenAssistant/oasst1/resolve/main/2023-04-12_oasst_prompts.messages.jsonl.gz) is checked by digest. Public message IDs in the CSVs trace back to that archive. Prompt text and raw tool results remain outside the repository.

## Sampling and grading

- The baseline contains the prior round's local changes. The [manifest](manifest.json) records hashes of the four changed routing and delivery files. Use the pre-change snapshot or apply the companion reverse patch only to a disposable copy of this candidate. A clean Git checkout is a different baseline. Preserve identical registry, dependency, model and local mirror contents for both arms.
- The main sample was fixed before implementation. The initial fitness pool could not provide eight unused prompts, so related activities were included before looking at requests. The sampler excludes normalized prompts from the earlier panels. The runner verifies panel hashes, compares IDs to earlier panels and checks exact normalized overlap with both legacy suites. The main panel retained all 64 requests. A task mentioning running software is still in the keyword group that captured it.
- The supplementary selection followed inspection of the main prompts. It used narrower groups and manual topic screening before either build was evaluated on the fresh requests. From 36 additional prompts, 16 concerned research, meals or exercise. A second screen added one walking question from three more candidates because “running” so often meant software. The recorded positions in focus.py reproduce the choice. This purposive sample has only two physical fitness cases. Keep it separate.
- Acceptable IDs and action expectations were recorded before inspecting either arm. First choice and top five score distinct displayed IDs in order of skills, candidates, resources and alternatives. Matching final ID components allows approved copies and can award supporting aids. The labels are incomplete. For example, a modern JavaScript reference could help a type-checking task even if it was absent from the accepted list. Requests without accepted IDs count for confident errors and action usefulness. Extra unverified external links never count.
- A false miss is an eligible no-match without any accepted item among the first five. A confident error is a ready response without any accepted primary recommendation or a hard contradiction of a requirement. No hard conflicts were recorded. Useful guidance requires a concrete, applicable step or a necessary question. Named candidates, off-topic questions and checks that omit central constraints fail. A useful step may still need more work to finish the task.
- The implementer reviewed 75 main and 25 supplementary distinct cards using shuffled-by-digest order within each question, without build names. Identical cards were graded once. Wording can reveal the arm. No independent second reviewer or model execution was used. Do not train on these results or reuse them as fresh evidence.
- The old round 3 panels are development regressions now. Replays use the original ID labels. Their old action judgments do not apply to changed guidance.

## Local reproduction

Use Node 24 and Python with tiktoken and a local o200k_base cache. Set ARCHIVE to the pinned gzip file, BASE to the separate pre-change snapshot and OUT to a new private scratch folder. Run from the project root.

```sh
mkdir -p "$OUT/focused"
python3 -B bench/public-briefs/round3/sample.py "$ARCHIVE" "$OUT/old.json"
python3 -B bench/public-briefs/round3/focused.py "$ARCHIVE" "$OUT/old.json" "$OUT/old-focus.json"
python3 -B bench/public-briefs/round4/sample.py "$ARCHIVE" "$OUT/old.json" "$OUT/old-focus.json" "$OUT/panel.json"
python3 -B bench/public-briefs/round4/focus.py "$ARCHIVE" "$OUT/old.json" "$OUT/old-focus.json" "$OUT/panel.json" "$OUT/selected.json"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/panel.json" "$OUT"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/selected.json" "$OUT/focused"
python3 -B bench/public-briefs/score.py "$OUT" round4
python3 -B bench/public-briefs/score.py "$OUT/focused" round4 focused
for dir in "$OUT" "$OUT/focused"; do
  node bench/public-briefs/delivery.cjs "$BASE" . "$dir"
  node bench/public-briefs/round3/offline.cjs "$BASE" . "$dir"
done
```

The pair runner warms both handlers and alternates order. Upstream discovery is disabled, and each task is passed to find_kit once per build. Timing covers the local handler. MCP arguments and result JSON are counted separately. The board replay, warm-ups and forced read probes are outside the workload totals. The score command produces decisions.csv and scores.json in the specified scratch folder. The published results files omit raw rows and add status counts, network warnings and disconnected probes. The delivered CSVs preserve each reviewed key, rank, timing and token count.

| Evidence | Main | Supplement |
| --- | --- | --- |
| Prespecified IDs and action expectations | [Labels](labels.json) | [Labels](focused/labels.json) |
| Card judgments | [Review](review.json) | [Review](focused/review.json) |
| Per-request results | [CSV](decisions.csv) | [CSV](focused/decisions.csv) |
| Metrics and delivery | [Summary](results.json) | [Summary](focused/results.json) |

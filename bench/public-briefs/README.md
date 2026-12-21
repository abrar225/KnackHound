# Public evaluation protocol

The source is [OpenAssistant Conversations, OASST1](https://huggingface.co/datasets/OpenAssistant/oasst1) by the OpenAssistant contributors, published under Apache 2.0. Use [the original prompt archive](https://huggingface.co/datasets/OpenAssistant/oasst1/resolve/main/2023-04-12_oasst_prompts.messages.jsonl.gz) with sample.py. The runner reads a local copy. Keep prompt text outside the repository.

The selection script, seed and panel were frozen before implementing the candidate. The panel SHA-256 is bca737f9bb44e0ee3bf3e5bdfb5fe80408b5a670878404491dc8bdc3f91b663c. The script selects eight distinct, reviewed, non-synthetic English first turns from each keyword stratum, with moderation and length filters. The first office pool had six items. Professional documents and CSV were included before opening any prompts. Do not replace inconvenient cases or inspect this panel for tuning. Inspect mismatched tasks after the code is frozen and before running either arm. Mark ambiguous or out-of-scope cases explicitly. Exclude only unsafe, personally identifying or duplicate prompts from execution, with a reason. Flag overlap with pre-existing evaluations.

## Scoring decisions

- Grade the primary requested output, including constraints. Record acceptable skill IDs, supporting resources, an independently useful action and any missing evidence by message ID before reading either result. Keep the recorded category even when a keyword is misleading. A request with no defensible catalog match is a coverage gap. List these separately and keep them in the all-request denominator.
- For each eligible request count the first distinct recommendation and any of the first five. Use the displayed order of skills, then candidates, then resources, followed by alternatives. Exclude unverified external discovery. Separately report the existing skill-only scorecards unchanged. A false no-match means no_match with no acceptable item among the first five on an eligible request. A confident error means ready with no accepted primary item, or a hard conflict, over all requests.
- Assess whether the compact guidance supplies a concrete, applicable next action or asks a necessary question. A correct label alone earns no credit. This is a reviewer judgment about assistance, not verified completion. In live trials, compare the finished answers with the same task requirements.
- Run in-process MCP with identical arguments, external discovery disabled and common catalog pins. Count attempts, exceptions and bytes. Warm both arms, alternate the execution order, separate discovery from optional read and expansion probes, and report measured latency. Count serialized inputs and outputs separately with a fixed tokenizer. Client usage, tool payloads and billed cost have different denominators.
- Keep the result even when negative. After inspecting output, use another independent panel for the next iteration.

## Reproduction

Use the pre-change working directory snapshot for the baseline. Its P0 changes were uncommitted. Checking out the GitHub revision alone gives a different comparator. Both roots need the repository dependencies and the same skill and federation pins. The resource registry differs by four links. Keep the downloaded archive, prompt copies and raw responses in a private temporary folder outside the repository.

```sh
python3 bench/public-briefs/sample.py "$OUT/prompts.gz" "$OUT/panel.json"
node bench/public-briefs/compare.cjs "$BASE" . "$OUT/panel.json" "$OUT"
python3 bench/public-briefs/score.py "$OUT"
node bench/public-briefs/delivery.cjs "$BASE" . "$OUT"
# Optional public pinned GitHub reads, with no raw briefs or user identifiers
node bench/public-briefs/delivery.cjs "$BASE" . "$OUT" --read-pins
```

The scorer needs Python with tiktoken and the o200k_base data. The baseline archive was snapshotted before code changes. With a separate disposable copy of the evaluated candidate, the companion reverse patch restores the files needed for the routing comparison. Never apply it to the active working tree.

- [Labels](labels.json) use exact final ID components to accommodate multiple approved copies. The labels were written after implementation and before viewing any outputs. A generic method is acceptable only when it can aid the primary task. The two exclusions are explicit. These are single-reviewer judgments. They do not establish complete catalog ground truth.
- [Review](review.json) records one decision per distinct card within each question. The review key is a digest of the public message ID, primary items and actionable text. The reviewer saw this text and IDs, with neither build name nor rank score. The reviewer saw duplicates only once. The code author also reviewed the results, so the wording may have revealed the build. Checks, questions and follow-ups qualified for action credit. Generic boilerplate and candidate names alone did not. Missing a step fails the action rubric where it is essential. A hard conflict requires a direct contradiction of an explicit requirement. Ordinary omissions and poor rankings are scored separately.
- [Decisions](decisions.csv) contains the measured per-arm records with the traceable public message IDs. The results are frozen. Repeat runs will differ in timing. New or altered guidance requires fresh review and a different panel for claims about generalization.
- Compare uses an exact normalized overlap check against both existing scorecards. The recorded run also checked field and release fixtures. The source may overlap model training data. Keyword strata are approximate and contain false positives. The 19 cases with no accepted ID remain in the all-request metrics.
- Delivery probes are separate from the one-call workflow. The offline run drops connectivity after discovery. The optional online run permits only approved, pinned raw GitHub paths, shares one bounded response per URL between arms and leaves all checksum and license checks in place. It does not measure independent network latency or uptime.

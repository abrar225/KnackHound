# KnackHound reliability and routing verification

December 21, 2026 · Local candidate compared with GitHub revision `012afff`. No production change was made.

## What changed

- **P0** accepts a comma-separated stack or an array. A compatible workflow preserves all structured actions. A conflict produces one question. The first reply gives a check and a usable link. The website expands only on request. Hosted compact skill reads return focused source excerpts and the required notices.
- **P0 delivery** checks curated files before recommending them and verifies license bytes against pinned hashes. The site build checks the curated inventory and generates a second copy of inherited notices. A missing or corrupt dependency cannot silently become a ready recommendation. Offline searches also require local community instructions and notices.
- **P1** adds task-specific guidance and reference links for writing, study, office work, business, creative work, research and personal planning. It distinguishes an outline from a video and source notes from the required output. A relevant reference alone remains partial. [External discovery](FEDERATION.md#live-discovery-for-uncovered-requirements) is bounded and optional. It never installs a result.
- **P2** distinguishes technical failures, clarifications, attempts, retries, recovered operations and reports with a known outcome. [Feedback and dashboard definitions](FEEDBACK.md) describe the denominators and retention. Existing missing attempts cannot be recovered from old rows.

## Claude board replay

The [replay fixture](../bench/claude-replay.cjs) reproduces the visible board brief and compact accessibility read with fresh IDs. The screenshot sequence includes 14 calls across eight event IDs, with nine marked failed. It includes multiple requests. Two collapsed kit-expansion failures have no visible explanation.

| Check | Earlier build | Candidate |
| --- | --- | --- |
| Original request with stack string | Rejected before routing | Ready on first call |
| Array plus matching workflow and intent | Rejected on mutually exclusive inputs | Same kit as original |
| Array and intent only | Ready | Same kit as original |
| Expand the selected ID with the original request | Rejected at nested stack validation | Successful, optional |
| Accessibility read in a full checkout | Successful | Short excerpt with MIT notice |
| Missing inherited notice | Hosted screenshot requested a local fetch | Verified bundled copy restores it. Without valid evidence, omit it from ready results |
| Plain board brief without structured fields | No verified match | Design, reusable motion and accessibility |

The first two errors were independently reproduced. The third failure is confirmed by the screenshot. The exact reason that the live host lacked the file remains unknown. A missing-file test covers that failure without altering the original skill.

The corrected replay returns `frontend/frontend-design`, `ui-ux/animate`, `ui-ux/fixing-accessibility` and MDN. The text includes the named stack, reusable motion, narrow screens, moving a card by keyboard, focus retention and legible progress with reduced motion. This tests guidance. It does not run a finished board or grade its implementation.

### Payload measurements

Both versions used the same full checkout for the accessibility read. Compare successful responses using the normalized control for discovery and expansion. These three reads are a fixed comparison workload. The new first reply can stand alone.

| Serialized MCP result | Earlier bytes | Candidate bytes | Earlier tokens | Candidate tokens |
| --- | ---: | ---: | ---: | ---: |
| Successful discovery | 1,917 | 1,429 | 508 | 354 |
| Optional full kit | 6,502 | 5,148 | 1,637 | 1,159 |
| Optional compact accessibility read | 13,422 | 4,349 | 3,283 | 1,092 |
| Same three successful calls | 21,841 | 10,926 | 5,428 | 2,605 |

The three outputs used **52.0% fewer tokens** with the local `o200k_base` tokenizer. Discovery alone used 30.3% fewer. The excerpt is shorter than the earlier full skill and retains the notice. Read the full source if prerequisites matter. These counts include both the structured and text fields in the serialized SDK result. A host may expose different fields to a model. They exclude tool schemas, user input, model output, network framing and billing. Claude billed usage and savings compared with an unassisted task are unknown.

A separate correction sequence used the original, array-only correction and normalized control. It required three calls and two errors to reach a ready card before the changes. The original request now succeeds in one call. This is a controlled replay, not a reconstruction of all 14 screenshot calls. Eleven alternating warm runs after a warm-up took median 13.3 ms for the old three calls combined and 13.4 ms for the new first call. Local timings exclude model and network latency. The candidate card occupies 1,463 bytes including example JSON-RPC framing with request ID 1, within the 2,048-byte budget.

## Routing accuracy

Both scorecards passed their existing checks. Top choice counts only eligible cases. The pooled rate weights the two suites by eligible tasks. Neither benchmark establishes production success or user satisfaction.

| Held-out metric | Earlier | Candidate |
| --- | ---: | ---: |
| Main first choice | 164/243 (67.5%) | 164/243 (67.5%) |
| General first choice | 47/103 (45.6%) | 52/103 (50.5%) |
| Pooled first choice | 211/346 (61.0%) | 216/346 (62.4%) |
| Main top-five recall | 88.1% | 88.1% |
| General top-five recall | 72.8% | 75.7% |
| General false no-match | 20.4% | 16.5% |
| General confident wrong | 10.4% | 10.4% |

Full-suite median card size fell from 1,676 to 1,272 bytes on the main suite and from 1,686 to 1,263 bytes on the general suite. Main top-five returned precision slipped from 53.7% to 53.6%. General returned precision rose from 36.2% to 38.3%.

**Where to improve next.** Across the full general suite, education moved from 3/14 to 7/14 first choices and office from 12/19 to 13/19. Writing improved from 2/8 to 3/8 at first choice but dropped from 5/8 to 4/8 in the top five. Research dropped from 5/8 to 4/8 at first choice, with top-five recall unchanged. Meal and fitness tasks still have no qualifying skill in nine cases. Reference links provide limited support. Prioritize these gaps and review examples on a fresh evaluation set before further tuning. The long-term targets of 90% pooled and 85% general accuracy remain open.

## Verification and release

1. Run `node bench/claude-replay.cjs` using Node 24 and the locked MCP SDK. An optional numeric port targets a loopback production build. The runner issues independent diagnostic calls, including the two controls.
2. Run `npm test`, `npm run scorecard:check`, `npm run scorecard:universal:check`, `node bench/scorecard/release.cjs` and `node scripts/check-mcp.js`. All passed with 249 Node tests, 19 Python tests and 21 release fixtures. Generated docs, registry and index were rebuilt. Validation reports 49 uncertain licenses, one missing frontmatter block and one disambiguated duplicate name.
3. The locally unpacked npm tarball passed all five replay checks with the workspace dependencies. The site production build verified curated notices, passed the motion catalog test and generated 3,448 pages. Type checking, two site catalog tests, one MCP test and a simulated MySQL transaction test passed. Astryx reported 20 passes and two warnings about confirming the external Figtree font. The build also reports Vite configuration and bundled directive warnings.
4. The built MCP handler passed eight calls apiece under Claude, ChatGPT and Gemini labels with SDK 1.32.2 used for the local replay. The direct handler checks covered the request, control, expansion, notice, ambiguity, partial coverage, offline behavior and essay editing. Separate tests cover missing files, hash mismatches and mocked search providers. These are protocol checks without commercial model accounts. The Brave provider and live end-to-end host usage remain unverified.
5. Local HTTP tests passed for discovery and the playbook. A mobile browser run verified one lookup, external opt-out and manual expansion. A later run timed out waiting for the earlier keyboard wording. The assertion now checks card movement, focus and reduced motion. The React component passed in memory with the updated text. A new browser run remains outstanding because the workspace approval service ran out of credits. Run `site/tests/kit-navigation.test.mjs` against the local release build before deployment.

**Rollout recommendation.** Use staging first with external discovery disabled. Retest the board and notice on the deployed artifact, including an actual Claude conversation. Compare the same task with the same model without a connector. Check known completions and relevance separately from technical success. Enable automatic discovery only after verifying the intended provider and opt-out behavior. Keep the previous build and catalog together for rollback. A privacy or source-policy issue can be isolated with `KNACKHOUND_UPSTREAM_SEARCH=0`.

# Claims register

Every string and number shown in the film, with its source. "Live" means https://knackhound.vercel.app, read with Playwright Chromium (plain HTTP gets the Vercel checkpoint). Retrieved 2026-12-04, then **re-fetched 2026-12-04 before the final render**. The diff showed only the homepage hero's rotating demo line (the typing demo changes on every load). No counter, date, count or wording that the film uses had changed.

Status: **verbatim** = exact source string; **paraphrase** = the brief's wording, checked against the source meaning; **data** = taken from raw router or registry output; **repo** = from repository source.

| id | scene & time | on-screen text | source | verbatim source string | retrieved | status |
|---|---|---|---|---|---|---|
| C01 | S1 0.00–2.00 | KnackHound · System Boot | `site/components/motion/BootProgressHUD.tsx` | `KnackHound · System Boot` | 2026-12-04 | repo |
| C02 | S1 | Skip / Esc | same file | `Skip` `Esc` | 2026-12-04 | repo |
| C03 | S1 | Warming router & skill registry | same file | `Warming router & skill registry` | 2026-12-04 | repo |
| C04 | S1 | Drag or tap spheres | same file | `Drag or tap spheres` | 2026-12-04 | repo |
| C05 | S1 | Thinking.. / Indexing.. / Warming.. / Locking.. / Ready. (at 0 / 22 / 48 / 76 / 96 %) | same file | label thresholds 0, 22, 48, 76, 96 | 2026-12-04 | repo |
| C06 | S1 | 12 % → 100 % in steps | brief §5 S1 (counter animation, not a product claim) | n/a | n/a | brief |
| C07 | S2 2.00 | 14 domain strips: Orchestration 13 · Planning 22 · Architecture 6 · Engineering 36 · Design & UX 31 · Frontend 15 · Mobile 5 · Backend & API 11 · Security 4 · Automation 6 · Search & outreach 2 · Writing & social 11 · Media 8 · Agent tooling 22 | live home, domain section | same names and counts | 2026-12-04 | verbatim; heights ∝ count (count/36 × 420 px). They are not summed anywhere |
| C08 | S2 2.00–5.50 | 12 skill cards: domain chip, title, description, file count, license | `registry/skills.json` and live home featured cards | e.g. `frontend/frontend-design` Apache-2.0; `ui-ux/taste-skill` MIT; `media/hyperframes` unverified; `architecture/graphify` unverified; `engineering-ops/tdd` unverified; `orchestrator/gravitas` MIT; `frontend/vercel-react-best-practices` MIT; `orchestrator/find-skills` MIT; `ui-ux/fixing-accessibility` MIT; `automations/webapp-testing` Apache-2.0; `engineering-ops/systematic-debugging` MIT; `planning/spec-driven-development` MIT | 2026-12-04 | data. Titles follow the site's title-casing of ids. Long descriptions are truncated with "…". Hyperframes, Graphify and Tdd carry **unverified** |
| C09 | S2 | So many skills. / One task. / Which one fits? / Stop guessing. | brief §5 S2 | n/a (rhetorical copy) | n/a | brief |
| C10 | S3 6.00 | Introducing · KnackHound · MCP | brief §2.4, §5 S3; product name from site | `KnackHound`; the MCP endpoint exists at `/api/mcp` | 2026-12-04 | brief |
| C11 | S3 7.00/7.25 | The right skills / for every agent task. | live home hero | `The right skills for every agent task.` | 2026-12-04 | verbatim (split over two beats) |
| C12 | S4 8.00 | Describe your task | live home hero console | `Describe your task` | 2026-12-04 | verbatim |
| C13 | S4 8.10–9.45 | Landing page for my app — design only, free resources only. | brief §5 S4, sent to the live router | n/a (user brief) | 2026-12-04 | brief |
| C14 | S4 9.00 | SNIFFING · ui-ux · frontend | `site/components/HeroSearchBar.tsx` badge pattern `SNIFFING · ${domain}`; router domains for this brief | pattern verbatim | 2026-12-04 | repo + data |
| C15 | S4 | Track it | live home hero button | `Track it` | 2026-12-04 | verbatim |
| C16 | S4 rail | 01 Sniff · 02 Track · 03 Point · 04 Fetch | live home "how it hunts" | `Sniff` `Track` `Point` `Fetch` | 2026-12-04 | verbatim |
| C17 | S4 rail | PARSE CONSTRAINTS · CURATED + VERIFIED · EVIDENCE GATE · STAGE BY STAGE | short labels summarising the four hunt texts (C19–C23) | n/a | n/a | paraphrase |
| C18 | S4 9.50 | design only · free resources only (chips) | the typed brief, and the live hunt text naming “design only” and “free resources only” | `boundaries such as “design only” or “free resources only”` | 2026-12-04 | verbatim |
| C19 | S4 9.55 | Limits are never traded away. | live home, Sniff | `Limits are never traded away.` | 2026-12-04 | verbatim |
| C20 | S4 9.60 | router constraints: design-only · no-implementation · no-deployment · free-resources-only | `assets/data/router-results.json`, brief 1 | `constraints: ["design-only","no-implementation","no-deployment","free-resources-only"]` | 2026-12-04 | data |
| C21 | S4 10.25–11.75 | 192 curated skills · 1,567 verified community skills | live home stats | `192` curated skills, `1,567` verified community skills | 2026-12-04 (re-fetched, unchanged) | verbatim; shown separately, never summed |
| C22 | S4 | curated first · then license-checked, pinned to exact commits | live home, Track | `Searches curated skills first, then 1,567 license-checked community skills pinned to exact immutable commits.` | 2026-12-04 | paraphrase |
| C23 | S4 belt | Frontend Design anthropics/skills pinned e4bb5d9 · Design Taste Frontend leonxlnx/taste-skill pinned f6b7657 · Fixing Accessibility ibelick/ui-skills pinned 65cc0ed · Systematic Debugging obra/superpowers pinned 22f0b46 · Spec Driven Development addyosmani/agent-skills pinned 39b723c · Webapp Testing anthropics/skills pinned e4bb5d9 | `registry/skills.json` upstream repo and commit (first 7 characters) | as listed | 2026-12-04 | data |
| C24 | S4 12.00 | Claims READY only with evidence: | live home, Point | `Claims READY only with evidence: the right kind of task and verified coverage for every named technology.` | 2026-12-04 | verbatim |
| C25 | S4 12.50/13.00 | the right kind of task · verified coverage for every named technology | same | same | 2026-12-04 | verbatim |
| C26 | S4 12.05–14.45 | Frontend · Apache-2.0 · Frontend Design · frontend/frontend-design · design · "Set a direction from content and constraints." | `router-results.json` brief 1, stage `design` | skill `frontend/frontend-design`, license `Apache-2.0`, reason `Set a direction from content and constraints.` | 2026-12-04 | data |
| C27 | S4 13.50 | READY · 2 stages / READY stamp | router `status: ready` with 2 stages; badge pattern `READY · n stages` from `HeroSearchBar.tsx` | `ready`, 2 stages | 2026-12-04 | data + repo |
| C28 | S4 14.40 | STAGE 1 · design/design · Frontend Design · Check: Inspect hierarchy and layout with representative content, including narrow screens. | `router-results.json` brief 1, stage 1 | check string verbatim | 2026-12-04 | data |
| C29 | S4 14.60 | STAGE 2 · design/verify · Fixing Accessibility · Check: Test keyboard navigation and responsive behavior. Check reduced motion when animation is present. | `router-results.json` brief 1, stage 2 (`ui-ux/fixing-accessibility`, MIT) | check string verbatim | 2026-12-04 | data |
| C30 | S4 15.00 | Hands over one stage at a time with its verification check. | live home, Fetch | `Hands over one stage at a time with its verification check.` | 2026-12-04 | verbatim |
| C31 | S5 16.25/17.00 | Nothing fits? / It says so. | brief §5 S5; backed by live Fetch text `Unsure? Returns a transparent shortlist, never a blind guess.` and the S7 row 4 no_match | n/a | 2026-12-04 | brief |
| C32 | S6 18.00–22.00 | Plan it. · Design it. · Build it. · Ship it. · For developers. · For designers. · For founders. · For everyone. | brief §5 S6 | n/a | n/a | brief |
| C33 | S7 22.00 | From brief to task kit. | live `/mcp` | `From brief to task kit.` | 2026-12-04 (re-fetched, unchanged) | verbatim |
| C34 | S7 | LIVE ROUTER RESULTS · KNACKHOUND.VERCEL.APP/API/KIT | the endpoint actually called (`/api/kit?task=`) | n/a | 2026-12-04 | data |
| C35 | S7 row 1 | Make my site not look AI-made → READY · 4 stages · scope → design → implement → verify | `router-results.json` | `status: ready`, workflow `new-web-project`, stages `scope`, `design`, `implement`, `verify` | 2026-12-04 | data |
| C36 | S7 row 2 | Fix this bug without breaking anything → READY · 2 stages · Systematic Debugging → Verification Before Completion | `router-results.json` | `ready`, `debug`; skills `systematic-debugging`, `verification-before-completion` | 2026-12-04 | data |
| C37 | S7 row 3 | Plan a PRD for a habit tracker app → READY · 2 stages · Spec Driven Development → Planning And Task Breakdown | `router-results.json` | `ready`, `plan`; skills `spec-driven-development`, `planning-and-task-breakdown` | 2026-12-04 | data |
| C38 | S7 row 4 | Launch video for my side project → NO VERIFIED KIT · Shortlist of 5 candidates · gap reported, not guessed | `router-results.json` | `status: no_match`, 5 shortlist candidates, gap reported | 2026-12-04 | data |
| C39 | S8 26.00/28.00 | Connect once. / Skills on demand. | brief §5 S8 | n/a | n/a | brief |
| C40 | S8 26.00–28.75 | Claude · Claude Code · ChatGPT · Codex · Gemini · Gemini CLI · Antigravity · Cursor · GitHub Copilot · Windsurf · Cline · Zed | live home agent list (site order) | same 12 names | 2026-12-04 | verbatim; plain text chips, no logos |
| C41 | S8 28.50–29.50 | $ claude mcp add --transport http knackhound https://knackhound.vercel.app/api/mcp | `site/components/ConnectPanel.tsx`; endpoint on live `/mcp` | `claude mcp add --transport http knackhound https://knackhound.vercel.app/api/mcp` | 2026-12-04 | repo + verbatim |
| C42 | S9 30.00 | Motion Playbook. | live home / nav | `Motion Playbook` | 2026-12-04 | verbatim |
| C43 | S9 30.35 | 237 animations. Running live. | live home | `237 award-level animations, running live inside KnackHound.` | 2026-12-04 (re-fetched, unchanged) | paraphrase (brief wording) |
| C44 | S9 31.00–32.50 | Aurora · Dither globe · Character sphere · Kinetic type (+ tags DITHER · REACT / 3D · CANVAS / TYPE · DOM), each a recording of the live example | live Playbook `#/c/dc-aurora`, `#/c/dc-dither-globe`, `#/c/character-sphere`, `#/c/kinetic-type`; `assets/data/motion-examples.json` | example titles | 2026-12-04 | data; see `playbook-attribution.md` |
| C45 | S9 33.00–33.50 | Parameter controls · Reusable agent prompts · Recorded source attribution | live home | `237 live previews, parameter controls, reusable agent prompts and recorded source attribution in one daylight workspace.` | 2026-12-04 | verbatim fragments (the brief's shorter pill text was swapped for the site's words) |
| C46 | S10 34.05 | MOST COMPLETE MATCHES IN THE RECORDED PEER TEST | live home benchmark | `Most complete matches in the recorded peer test` | 2026-12-04 (re-fetched, unchanged) | verbatim |
| C47 | S10 34.00–34.75 | 10/12 · 2/12 | live home benchmark | `covered every required component on 10 of 12 original briefs. The next measured platform covered 2 of 12.` | 2026-12-04 (re-fetched, unchanged) | verbatim numbers |
| C48 | S10 34.30 | KnackHound’s first three skill results covered every required component / The next measured platform | same | `KnackHound’s first three skill results covered every required component` / `The next measured platform` | 2026-12-04 | verbatim; no competitor named |
| C49 | S10 34.30 | Recorded peer test · 12 briefs · method on GitHub. | brief (mandatory qualifier); method link on live home goes to `github.com/abrar225/KnackHound/tree/main/bench` | `Benchmark methodology` → GitHub | 2026-12-04 | brief, checked |
| C50 | S10 35.00–35.75 | Pinned. · Licensed. · Scripts never run. · Open. | live home Pedigree | `Pinned` `Licensed` `Scripts never run` `Open` | 2026-12-04 | verbatim |
| C51 | S11 36.00 | Let’s hunt. | live home footer CTA | `Let’s hunt.` | 2026-12-04 | verbatim (curly apostrophe) |
| C52 | S11 37.10 | KnackHound (mark + wordmark) | `site` BrandLogo / `home.css` | mark SVG paths, wordmark colours | 2026-12-04 | repo |
| C53 | S11 37.15 | knackhound.vercel.app | the live site URL | n/a | 2026-12-04 | verbatim |
| C54 | S11 37.50 | Route every task. Verify every skill. | live footer; `site/components/SiteShell.tsx` | `Route every task.` `Verify every skill.` | 2026-12-04 | verbatim |
| C55 | S11 37.90 | github.com/abrar225/KnackHound · MIT | repository URL; `LICENSE` (MIT License) | `https://github.com/abrar225/KnackHound`, `MIT License` | 2026-12-04 | verbatim |

## Forbidden-claims sweep

The compositions were searched for: best, #1, perfect, 100 %, never wrong, free (as a claim), works with every agent, AI-powered, 1,702 or any summed or rounded count, competitor names, and "verified" next to Hyperframes, Graphify or Tdd. None appear.

- "free resources only" is the user's brief and the router constraint, not a pricing claim.
- "every agent task" is the site's own tagline, not "works with every agent".
- The boot HUD's tip card (FIELD TIP 01/05) mentions 1,702, so it is **left out** of S1.

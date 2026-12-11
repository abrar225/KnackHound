<p align="center">
  <a href="https://knackhound.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
      <img src="docs/assets/logo-light.svg" alt="KnackHound" height="64">
    </picture>
  </a>
</p>

<h3 align="center">Your agent’s nose for the right skill.</h3>

<p align="center">
  Describe the task. KnackHound tracks down the instructions, references and checks your AI agent needs,<br>
  hands them over one stage at a time, and says so when nothing fits.
</p>

<p align="center">
  <a href="https://knackhound.vercel.app"><b>Website</b></a> ·
  <a href="#connect-your-agent"><b>Connect</b></a> ·
  <a href="https://knackhound.vercel.app/playbook"><b>Motion Playbook</b></a> ·
  <a href="docs/BENCHMARKS.md"><b>Benchmarks</b></a> ·
  <a href="llms.txt"><b>llms.txt</b></a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-FF5B1F?style=flat-square">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-remote%20%2B%20stdio-14130F?style=flat-square">
<!--counts:badges-->
  <img alt="3,139 deliverable skills" src="https://img.shields.io/badge/deliverable%20skills-3%2C139-14130F?style=flat-square">
  <img alt="368 curated skills" src="https://img.shields.io/badge/curated%20skills-368-14130F?style=flat-square">
  <img alt="2,824 verified community skills" src="https://img.shields.io/badge/verified%20community%20skills-2%2C824-14130F?style=flat-square">
  <img alt="237 Motion Playbook" src="https://img.shields.io/badge/Motion%20Playbook-237-14130F?style=flat-square">
<!--/counts:badges-->
  <img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-14130F?style=flat-square">
</p>

<p align="center">
  <img src="docs/assets/screenshots/home.jpg" alt="The KnackHound website: the headline “Your agent’s nose for the right skill” beside a live find_kit result for a React portfolio redesign" width="100%">
</p>

## What it is

Agent skills are everywhere now: thousands of `SKILL.md` files across GitHub, skills.sh and SkillsMP. The hard part is no longer finding *a* skill. It is knowing which one fits **this** task, whether it is licensed to use, and whether anything fits at all.

KnackHound is a skill router that any AI agent can call:

- **Sniff.** It reads your brief, stack and limits such as “design only” or “free resources only”, and never trades a hard limit away.
- **Track.** It searches **<!--count:curated-->368<!--/count--> curated skills** and **<!--count:community-->2,824<!--/count--> license-checked community skills** pinned to exact upstream commits with hybrid keyword and semantic retrieval, plus **<!--count:resources-->187<!--/count--> developer resources**.
- **Point.** It answers `READY` only with evidence: the right kind of work and a skill that covers every named technology. Every route is then checked against semantic retrieval over the whole catalog: a closer specialist joins the kit, labelled, and a route that does different work from what you asked is withheld.
- **Fetch.** It hands over one stage at a time with a check to verify. When it is unsure, it returns a short list of candidates for your agent to judge instead of guessing.

Discovery and reading write **zero files** to your project.

## 30-second demo

```bash
git clone https://github.com/abrar225/KnackHound && cd KnackHound
npm ci
node bin/knackhound.js find "Redesign my portfolio website in React"
```

```text
# Redesign an existing website

Status READY
- frontend/frontend-design · Apache-2.0. Set a direction from content and constraints.
- ui-ux/refactoring-ui · MIT. Implement a focused, stack-native change.
- frontend/vercel-react-best-practices · MIT. Implement a focused, stack-native change.
- Refactoring UI · paid · MDN Web Docs · free · React · free

**web-redesign/design**     Review one representative page with real content at phone and desktop widths.
**web-redesign/implement**  Compare the changed pages and exercise navigation, keyboard focus and the primary contact flow.
```

And when nothing in the catalog fits, it says so instead of sending your agent the wrong way. It still hands over the closest licensed skills, each with the evidence for it, for your agent to judge:

```text
$ node bin/knackhound.js find "Add Stripe subscription billing to my Next.js app"

Status NO_MATCH
- No verified kit for "Add Stripe subscription billing to my Next.js app" (stripe).

Candidates (read one only if it fits the brief)
- federated/pymodel/react-frontend-skills/nextjs · MIT. Next.js 16 App Router…
- federated/richnologies/ngx-stripe/ngx-stripe · MIT. Integrate ngx-stripe in an Angular application…
```

## Connect your agent

One endpoint for every client that speaks remote MCP, one pasted prompt for browser chats, and a local stdio server for everything else.

```text
https://knackhound.vercel.app/api/mcp
```

| Platform | How it connects | Setup |
| :--- | :--- | :--- |
| <img src="https://cdn.simpleicons.org/claude/D97757" width="16"> [**Claude**](https://claude.ai) (web and desktop) | Remote MCP connector | Settings → Connectors → *Add custom connector* → paste the endpoint. |
| <img src="https://cdn.simpleicons.org/claude/D97757" width="16"> [**Claude Code**](https://claude.com/product/claude-code) | Remote MCP | `claude mcp add --transport http knackhound https://knackhound.vercel.app/api/mcp` |
| [**ChatGPT**](https://chatgpt.com) | Connector where your plan allows it, or the task prompt | Add the endpoint as a custom connector, or paste the [task prompt](#browser-chats). |
| [**Codex**](https://developers.openai.com/codex) | Local MCP (TOML) | `node bin/knackhound.js mcp-config --target codex` and merge into your Codex config. |
| <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" width="16"> [**Gemini**](https://gemini.google.com) | Task prompt | Paste the [task prompt](#browser-chats); Gemini reads `llms.txt` and the selected skill. |
| <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" width="16"> [**Gemini CLI**](https://github.com/google-gemini/gemini-cli) | Remote MCP | `~/.gemini/settings.json` → `{"mcpServers":{"knackhound":{"httpUrl":"https://knackhound.vercel.app/api/mcp"}}}` |
| [**Antigravity**](https://antigravity.google) | Local MCP (JSON) | `node bin/knackhound.js mcp-config --target antigravity` and add it to MCP settings. |
| <img src="https://cdn.simpleicons.org/cursor/000000" width="16"> [**Cursor**](https://cursor.com) | Remote MCP | `.cursor/mcp.json` → `{"mcpServers":{"knackhound":{"url":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/githubcopilot/000000" width="16"> [**GitHub Copilot**](https://github.com/features/copilot) (VS Code) | Remote MCP | `.vscode/mcp.json` → `{"servers":{"knackhound":{"type":"http","url":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/windsurf/0B100F" width="16"> [**Windsurf**](https://windsurf.com) | Remote MCP | `mcp_config.json` → `{"mcpServers":{"knackhound":{"serverUrl":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/cline/18181B" width="16"> [**Cline**](https://cline.bot), <img src="https://cdn.simpleicons.org/zedindustries/084CCF" width="16"> [**Zed**](https://zed.dev) and any MCP client | Remote or local MCP | Use the endpoint, or `node bin/knackhound.js mcp-config` for a stdio entry. |

Then ask your agent to call `find_kit` with your task. To make it automatic, add the agent rule to your project’s `AGENTS.md`, `CLAUDE.md` or Cursor rules:

```bash
node bin/knackhound.js agent-rule
```

<a id="browser-chats"></a>
**Browser chats** (ChatGPT, Gemini, Claude.ai without a connector) only need this prompt in front of your task:

> Use KnackHound (https://github.com/abrar225/KnackHound). Read its task map at https://knackhound.vercel.app/llms.txt, pick the route for my task, and read only the skill for the current stage. My task: *redesign my existing portfolio website.*

<p align="center">
  <img src="docs/assets/screenshots/connect.jpg" alt="The connect section: the MCP endpoint, a tab per client with its exact configuration, and a list of supported platforms" width="100%">
</p>

Full setup, local stdio and HTTP options: [docs/WORKFLOWS.md](docs/WORKFLOWS.md) · [docs/DELIVERY.md](docs/DELIVERY.md)

## API verification

The hosted PacketLark beta lets agents run staging API checks through the KnackHound MCP connection. See [PacketLark beta setup](docs/PACKETLARK.md).

## Motion Playbook

A separate library inside KnackHound: **<!--count:motion-->237<!--/count--> award-level web animations and components** (221 runnable demos and 16 concepts), each with a live preview, a default prompt for your coding agent and its source credit. A separate link-only [directory](docs/MOTION-DIRECTORY.md) lists effects by other creators, credited and linked to their own pages, so an agent can find them without KnackHound hosting their work.

```bash
node bin/knackhound.js find-motion "magnetic button hover"
node bin/knackhound.js get-motion classic-magnetic-button
```

Agents use `find_motion` and `get_motion` over MCP. On the website, opening the Playbook changes the weather: the hound’s nose dot rises like a sun and night turns to day.

<p align="center">
  <img src="docs/assets/screenshots/playbook-transition.jpg" alt="Four frames of the transition: the night landing page, a rising orange sun, the daylight cover, and the Motion Playbook in daylight" width="100%">
</p>

## Benchmarks

KnackHound is judged on one question: when it says `READY`, is it right? Numbers below come from the repository’s own benchmarks, losses included.

| Measure | Result |
| :--- | :--- |
| READY answers that are right, 516 stratified briefs | **84.6%** (83.4% before the December 2026 catalog work; 64.5% before hybrid retrieval) |
| Confidently wrong, 516 stratified briefs | **7.4%** (7.8% before the December 2026 catalog work; 17.1% before hybrid retrieval) |
| Release fixtures: dropped requirements or hard-constraint violations | **0 of 21** (paraphrases, English/Hinglish pairs, vague and unsupported briefs) |
| Items shown on briefs nothing fits | **2.7** on average (1.9 before the December 2026 work, which lists closest matches labeled “not verified” instead of hiding them) |
| “Nothing fits” when a fitting skill existed | **4.9%** (8.1% before the December 2026 catalog work; 28.9% before hybrid retrieval) |
| Retrieval only: an acceptable skill among the first five | **89.4%** (85.4% before the December 2026 catalog work; 54.8% before hybrid retrieval). Finding a candidate is not the same as a complete, correct kit. |
| Everyday briefs (203, universal suite): right first result / card with nothing to act on | **47.2% / 0%** (31.6% / 23.2% before the December 2026 work) |
| Open-world briefs answered `READY` with the wrong skill | **1 / 32** (was 6 / 32 before evidence-gated routing; small sample) |
| Sealed held-out set, confidently wrong | **0 / 40** on the 2026-11-25 snapshot, **3 / 40** on a later run. The fixture is private and has not been re-run since hybrid retrieval. |

<p align="center">
  <img src="docs/assets/screenshots/benchmarks.jpg" alt="Benchmark cards on the website: 1/32 open-world wrong, 3/40 held-out wrong, 118/120 responses under 2 KiB, 0 files written" width="100%">
</p>

Method, caveats and every number: [docs/BENCHMARKS.md](docs/BENCHMARKS.md) · [bench/scorecard](bench/scorecard/README.md). The scorecard runs on every pull request and fails on a regression.

## Every skill has papers

- **Pinned.** Vendored skills are byte-for-byte copies of a recorded upstream commit, checked on every validation run.
- **Licensed.** Only freely redistributable licenses are delivered. The <!--count:unverified-->49<!--/count--> entries with unverified licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), not hidden.
- **Scripts never run.** Community skills are mirrored as text. Bundled scripts are not copied or executed.
- **Traceable.** Each skill folder holds its `SKILL.md`, a `SOURCE.json` with origin, commit and license, and the upstream’s supporting files.
- **Ranked on evidence.** Search order uses license tier, structure checks, trust scan, upstream recency, stars and opt-in outcome reports, shown as a quality badge with its full breakdown on every skill page. A missing signal counts as neutral.
- **Feedback is opt-in.** `report_outcome` records nothing without the user’s consent and an operator-configured sink, and never stores who you are. [docs/FEEDBACK.md](docs/FEEDBACK.md)

How the community atlas is built and filtered: [docs/FEDERATION.md](docs/FEDERATION.md) · [docs/SOURCES.md](docs/SOURCES.md)

## The collection

| Start with | What you will find |
| :--- | :--- |
| [Orchestration](docs/SKILLS.md#orchestrator) & [planning](docs/SKILLS.md#planning) | Requirements, specs, routing and context management |
| [Engineering](docs/SKILLS.md#engineering-ops) & [architecture](docs/SKILLS.md#architecture) | Debugging, verification, review and system design |
| [UI/UX](docs/SKILLS.md#ui-ux), [frontend](docs/SKILLS.md#frontend) & [mobile](docs/SKILLS.md#mobile) | Interfaces, motion, React, Three.js, Flutter and SwiftUI |
| [Backend](docs/SKILLS.md#backend-api) & [security](docs/SKILLS.md#security-bug-bounty) | Data, APIs, MCP, hardening and reverse engineering |
| [Automation](docs/SKILLS.md#automations), [media](docs/SKILLS.md#media) & [social](docs/SKILLS.md#social-media) | Browser workflows, creative tools and publishing |
| [Agent tooling](docs/SKILLS.md#agent-tooling) & [search visibility](docs/SKILLS.md#scraping-leads) | Skills, rules, hooks, discovery and outreach |

Install one skill, curated or community, into the skills-CLI layout (`.agents/skills/<name>/`):

```bash
node bin/knackhound.js add frontend/frontend-design
node bin/knackhound.js add federated/notharshhaa/devops-skills/k8s-review
```

Community skills install only checksum-verified content from their pinned upstream commit, with a `KNACKHOUND_SOURCE.json` provenance file. Bundled scripts are skipped unless you pass `--include-scripts`, and nothing is ever run. Use `--target claude`, `cursor` or `antigravity` for other layouts, or `export` for several curated skills at once. [CLI guide](docs/GETTING-STARTED.md)

## Works on every screen

<p align="center">
  <img src="docs/assets/screenshots/phone.jpg" alt="Three phone screenshots: the hero, the connect section and the Motion Playbook portal" width="100%">
</p>

## Develop

```bash
npm ci
npm test                      # validation, generated-docs check, Node and Python tests
npm run scorecard             # 516-brief routing scorecard (CI fails on regression)
npm run bench:adversarial     # open-world routing check
npm run serve                 # MCP and HTTP service on 127.0.0.1:3737

npm --prefix site ci && npm --prefix site/motion-playbook-source ci
npm --prefix site run dev     # the website
```

Repository rules for contributors and agents: [AGENTS.md](AGENTS.md) · Add a [skill](docs/ADDING-A-SKILL.md) or a [resource](docs/ADDING-A-RESOURCE.md) · [Licensing](docs/LICENSING.md)

---

<p align="center">
  Built and maintained by <a href="https://github.com/abrar225">Abrar Akhunji</a>. Repository code and curation are <a href="LICENSE">MIT</a>; copied materials keep their source terms.<br>
  Formerly SkillKit. Platform logos come from <a href="https://simpleicons.org">Simple Icons</a> and belong to their owners.
</p>

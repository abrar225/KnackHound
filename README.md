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
  <a href="https://www.npmjs.com/package/knackhound"><b>npm</b></a> ·
  <a href="#connect-your-agent"><b>Connect</b></a> ·
  <a href="https://knackhound.vercel.app/playbook"><b>Motion Playbook</b></a> ·
  <a href="docs/BENCHMARKS.md"><b>Benchmarks</b></a> ·
  <a href="llms.txt"><b>llms.txt</b></a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-FF5B1F?style=flat-square">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-remote%20%2B%20stdio-14130F?style=flat-square">
  <img alt="192 curated skills" src="https://img.shields.io/badge/curated%20skills-192-14130F?style=flat-square">
  <img alt="1,567 verified community skills" src="https://img.shields.io/badge/verified%20community%20skills-1%2C567-14130F?style=flat-square">
  <img alt="237 Motion Playbook entries" src="https://img.shields.io/badge/Motion%20Playbook-237-14130F?style=flat-square">
  <a href="https://www.npmjs.com/package/knackhound"><img alt="npm version" src="https://img.shields.io/npm/v/knackhound?style=flat-square&color=FF5B1F"></a>
  <img alt="Node 20+ recommended" src="https://img.shields.io/badge/node-20%2B%20recommended-14130F?style=flat-square">
</p>

<p align="center">
  <img src="docs/assets/screenshots/home.jpg" alt="The KnackHound website: the headline “Your agent’s nose for the right skill” beside a live find_kit result for a React portfolio redesign" width="100%">
</p>

## What it is

Agent skills are everywhere now: thousands of `SKILL.md` files across GitHub, skills.sh and SkillsMP. The hard part is no longer finding *a* skill. It is knowing which one fits **this** task, whether it is licensed to use, and whether anything fits at all.

KnackHound is a skill router that any AI agent can call:

- **Sniff.** It reads your brief, stack and limits such as “design only” or “free resources only”, and never trades a hard limit away.
- **Track.** It searches **192 curated skills** first, then **1,567 license-checked community skills** pinned to exact upstream commits, plus **168 developer resources**.
- **Point.** It answers `READY` only with evidence: the right kind of work and a skill that covers every named technology.
- **Fetch.** It hands over one stage at a time with a check to verify. When it is unsure, it returns a short list of candidates for your agent to judge instead of guessing.

Discovery and reading write **zero files** to your project.

## 30-second demo

```bash
npx --yes knackhound@0.0.1 find "Redesign my portfolio website in React"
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

And when nothing in the catalog fits, it says so instead of sending your agent the wrong way:

```text
$ node bin/knackhound.js find "Add Stripe subscription billing to my Next.js app"

Status NO_MATCH
- No verified kit for "Add Stripe subscription billing to my Next.js app" (stripe).
```

## Install from npm

Use Node.js 20 or newer. Node 22 or 24 is recommended for a new installation.

Run a command without a permanent global installation:

```bash
npx --yes knackhound@0.0.1 stats
npx --yes knackhound@0.0.1 search "React"
npx --yes knackhound@0.0.1 find-motion "magnetic button hover"
```

For regular use, install the CLI globally:

```bash
npm install --global knackhound@0.0.1
knackhound find "Redesign my portfolio website in React"
knackhound get frontend/frontend-design
knackhound mcp-check
```

The npm package includes catalog metadata for all 192 curated skills and the verified instructions and supporting files for 135 deliverable skills. The other 57 entries remain metadata-only under the current delivery policy. Verified community content is retrieved from pinned upstream sources when it is not cached, so those reads need network access. The Motion Playbook catalog is included; interactive previews are hosted on the website.

`find`, `search`, and `get` print results without writing to the current project. `get --out` and `export` write only when requested. Repository validation, upstream imports, tests, and website development require a Git checkout.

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
| [**Codex**](https://developers.openai.com/codex) | Local MCP (TOML) | `knackhound mcp-config --target codex` and merge into your Codex config. |
| <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" width="16"> [**Gemini**](https://gemini.google.com) | Task prompt | Paste the [task prompt](#browser-chats); Gemini reads `llms.txt` and the selected skill. |
| <img src="https://cdn.simpleicons.org/googlegemini/8E75B2" width="16"> [**Gemini CLI**](https://github.com/google-gemini/gemini-cli) | Remote MCP | `~/.gemini/settings.json` → `{"mcpServers":{"knackhound":{"httpUrl":"https://knackhound.vercel.app/api/mcp"}}}` |
| [**Antigravity**](https://antigravity.google) | Local MCP (JSON) | `knackhound mcp-config --target antigravity` and add it to MCP settings. |
| <img src="https://cdn.simpleicons.org/cursor/000000" width="16"> [**Cursor**](https://cursor.com) | Remote MCP | `.cursor/mcp.json` → `{"mcpServers":{"knackhound":{"url":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/githubcopilot/000000" width="16"> [**GitHub Copilot**](https://github.com/features/copilot) (VS Code) | Remote MCP | `.vscode/mcp.json` → `{"servers":{"knackhound":{"type":"http","url":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/windsurf/0B100F" width="16"> [**Windsurf**](https://windsurf.com) | Remote MCP | `mcp_config.json` → `{"mcpServers":{"knackhound":{"serverUrl":"https://knackhound.vercel.app/api/mcp"}}}` |
| <img src="https://cdn.simpleicons.org/cline/18181B" width="16"> [**Cline**](https://cline.bot), <img src="https://cdn.simpleicons.org/zedindustries/084CCF" width="16"> [**Zed**](https://zed.dev) and any MCP client | Remote or local MCP | Use the endpoint, or `knackhound mcp-config` for a stdio entry. |

Then ask your agent to call `find_kit` with your task. To make it automatic, add the agent rule to your project’s `AGENTS.md`, `CLAUDE.md` or Cursor rules:

```bash
knackhound agent-rule
```

<a id="browser-chats"></a>
**Browser chats** (ChatGPT, Gemini, Claude.ai without a connector) only need this prompt in front of your task:

> Use KnackHound (https://github.com/abrar225/KnackHound). Read its task map at https://knackhound.vercel.app/llms.txt, pick the route for my task, and read only the skill for the current stage. My task: *redesign my existing portfolio website.*

<p align="center">
  <img src="docs/assets/screenshots/connect.jpg" alt="The connect section: the MCP endpoint, a tab per client with its exact configuration, and a list of supported platforms" width="100%">
</p>

Full setup, local stdio and HTTP options: [docs/WORKFLOWS.md](docs/WORKFLOWS.md) · [docs/DELIVERY.md](docs/DELIVERY.md)

## Motion Playbook

A separate library inside KnackHound: **237 award-level web animations and components** (221 runnable demos and 16 concepts), each with a live preview, a default prompt for your coding agent and its source credit.

```bash
npx --yes knackhound@0.0.1 find-motion "magnetic button hover"
npx --yes knackhound@0.0.1 get-motion classic-magnetic-button
```

Agents use `find_motion` and `get_motion` over MCP. On the website, opening the Playbook changes the weather: the hound’s nose dot rises like a sun and night turns to day.

<p align="center">
  <img src="docs/assets/screenshots/playbook-transition.jpg" alt="Four frames of the transition: the night landing page, a rising orange sun, the daylight cover, and the Motion Playbook in daylight" width="100%">
</p>

## Benchmarks

KnackHound is judged on one question: when it says `READY`, is it right? Numbers below come from the repository’s own benchmarks, losses included.

| Measure | Result |
| :--- | :--- |
| Open-world briefs answered `READY` with the wrong skill | **1 / 32** (was 6 / 32 before evidence-gated routing) |
| Confidently wrong on the sealed held-out set | **3 / 40** (was 5 / 40) |
| First responses under 2 KiB | **118 / 120**, about 184 tokens at the held-out median |
| Files written to your project during discovery | **0** |
| Website, Lighthouse desktop | **100 / 100 / 100 / 100** |

<p align="center">
  <img src="docs/assets/screenshots/benchmarks.jpg" alt="Benchmark cards on the website: 1/32 open-world wrong, 3/40 held-out wrong, 118/120 responses under 2 KiB, 0 files written" width="100%">
</p>

Method, caveats and every number: [docs/BENCHMARKS.md](docs/BENCHMARKS.md)

## Every skill has papers

- **Pinned.** Vendored skills are byte-for-byte copies of a recorded upstream commit, checked on every validation run.
- **Licensed.** Only freely redistributable licenses are delivered. The 53 entries with unverified licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), not hidden.
- **Scripts never run.** Community skills are mirrored as text. Bundled scripts are not copied or executed.
- **Traceable.** Each skill folder holds its `SKILL.md`, a `SOURCE.json` with origin, commit and license, and the upstream’s supporting files.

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

Install one skill into an agent’s native layout:

```bash
npx --yes knackhound@0.0.1 export --target claude --ids frontend/frontend-design --out ~/code/my-portfolio
```

Use `--target cursor`, `antigravity` or `agents` for other layouts. [CLI guide](docs/GETTING-STARTED.md)

## Works on every screen

<p align="center">
  <img src="docs/assets/screenshots/phone.jpg" alt="Three phone screenshots: the hero, the connect section and the Motion Playbook portal" width="100%">
</p>

## Develop

```bash
git clone https://github.com/abrar225/KnackHound
cd KnackHound
npm ci
npm test                      # validation, 130 Node tests and 19 Python tests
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

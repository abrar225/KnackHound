# Connect and read one kit

Start the service from one maintainer checkout with `npm ci` and `npm run serve`. The default origin is `http://127.0.0.1:3737`. Other computers and cloud clients require a separately hosted HTTPS origin. A repository URL can supply a browser-readable task map.

| Consumer | Setup |
| --- | --- |
| Codex | Run `node bin/knackhound.js mcp-config --target codex` and add the resulting block to the client's MCP configuration. |
| Claude Code | Run `claude mcp add --transport http knackhound http://127.0.0.1:3737/api/mcp` against the running local service, or use the JSON stdio configuration. |
| Antigravity, Cursor, or a JSON stdio client | Run `node bin/knackhound.js mcp-config --target antigravity` and add the emitted `mcpServers.knackhound` entry to the client settings. |
| ChatGPT, Claude.ai, or Gemini text chat | On the website open `/mcp`, enter the task, choose **Prepare kit for a text-only chat**, then paste the result. A browsing client can read `/llms.txt`. |
| Other MCP clients | Connect to the service’s `/api/mcp` endpoint. Run `node scripts/check-mcp.js <endpoint>` to test discovery and one read. |

One project instruction can go into AGENTS.md or CLAUDE.md.

> For any non-trivial task, call KnackHound’s find_kit with the existing brief and known constraints. Use the first check and links directly. Expand only if the current stage needs more detail. If a requirement is missing, tell the user before applying a partial kit.

## Commands

Run in the maintainer checkout to query the local engine.

```sh
node bin/knackhound.js use "Redesign my portfolio website"
node bin/knackhound.js use "Redesign my portfolio website" --lock
node bin/knackhound.js verify-lock knackhound.lock.json
node bin/knackhound.js get frontend/frontend-design
node bin/knackhound.js get frontend/frontend-design --out ./selected-assets
node bin/knackhound.js handoff "Draft a newsletter from my notes"
```

With a service available, a consumer needs only the tiny client package. The client has zero npm runtime dependencies. Point `npx` at an existing client directory or a tarball built using `npm pack ./client`. Until publication the package path is required. Running the unqualified public `npx knackhound` resolves another project.

```sh
export KNACKHOUND_URL=http://127.0.0.1:3737
npx --package=/absolute/path/to/client -- knackhound use "Redesign my portfolio website"
npx --package=/absolute/path/to/client -- knackhound get frontend/frontend-design --out ./assets
```

Fresh archives and locks use exclusive writes. Files previously owned by the user are retained. A lock verifies local instruction and asset bytes, federated pins and notices, and the selected resource catalog metadata. Public linked resources can change independently of the metadata pin.

## Protocol

Read one item using `get_skill`, `read_skill_file`, or `get_resource`. Reviewed federated files load from their pinned mirror when available. Restricted entries return their upstream link. Use `explain_match` for selection and rejection reasons. HTTP accepts `POST /api/kit` with a JSON task, stack, optional workflow, or structured intent. Query parameters `format=explain`, `format=lock`, and `format=handoff` request richer forms. The handoff caps text at 12 KiB and marks truncated content. Use `GET /api/kit?id=<id>&format=archive` for one approved archive. Existing checkout owners can request a bulk native export only by supplying `--all`. Scripts are data throughout these operations.

Outcome collection requires a configured destination. Sharing task text requires explicit consent and `shareBrief: true`. See [feedback settings](FEEDBACK.md) for retention and reporting. Ratings are not used in production ranking.


Run `node bin/knackhound.js agent-rule` once and put the resulting line in the consuming project's `AGENTS.md` or `CLAUDE.md`. The rule is an instruction to the host. The host still decides whether to call the tool.

For compact discovery, POST the JSON request to `/api/find-kit`. POST its selected `kitId` and original `request` to `/api/get-kit` for the stages. Use the same arguments with MCP `find_kit` and `get_kit`. A text-only client can use `handoff`. Keep the server checkout outside the consuming project.

Prefer an array for `intent.stack`. A comma-separated string is also accepted and checked against the same list limits. A workflow already present in `intent.actions` is redundant. Conflicting actions produce a single clarification. Keep constraints and the original brief when answering. A corrected request may reuse the same event ID. Never repeat an unchanged permanent error.

Hosted callers can request a short excerpt with `get_skill` and `compact: true`. Omit `compact` and `focus` to read the full instructions. A missing license notice prevents delivery unless a verified copy is available. The site prebuild checks all eligible curated entries and generates the notice bundle. A cloud client should skip unavailable references. A local maintainer can restore pinned files with `knackhound fetch <id>`.

For a small model, `get_skill` accepts an optional `focus` string. The maintainer CLI equivalent is `get <id> --focus "<brief>"`. Returned excerpts quote the approved source verbatim and preserve its provenance and notices. Read the full file for prerequisites or caveats before applying a stage.

## Disconnected use

In a maintainer checkout, run `npm run prepare:mirror` while connected to prepare the priority community skills. The Hostinger build runs this step automatically. A clean npm package does not contain this workstation cache. Preparation requests only approved instruction and license files at pinned commits. It checks content hashes and stops the build if preparation fails. Run `node bench/public-briefs/round3/check-built.cjs` after a site build to check the file trace and exercise compact reads with network access disabled.

Include “offline only” in the original request when disconnected. This filters community choices to locally readable instructions and notices and suppresses web resources. On a normal lookup, `requiresNetwork: true` warns that the first returned skill needs connectivity. It covers only that first instruction and its notices. Skip that read when disconnected. Other suggestions and supporting files can have separate requirements. Use the available check or explain the gap. Avoid repeating a failed request without changing the cause.

The server shares concurrent downloads of approved mirror pins and retains up to 64 verified downloads per process. Errors are never cached. This temporary cache does not replace the prepared on-disk files.

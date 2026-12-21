"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, PlugZap } from "lucide-react";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { CopyButton } from "@/components/ui/CopyButton";
import { publicSiteOrigin } from "@/lib/brand";
import { platforms } from "@/lib/platforms";

type Mode = "mcp" | "chat" | "rule";

const mcpUrl = `${publicSiteOrigin}/api/mcp`;
const guideUrl = `${publicSiteOrigin}/llms.txt`;

const projectRule = "For a task needing guidance, call KnackHound find_kit once with the user’s brief and constraints (never clone or install the repository into the project). Use the check and links directly. Clarify only if needed. For extra detail read the active skill with get_skill (compact: true, focus: brief) or expand more stages with get_kit. Avoid identical retries. Verify every returned check; if KnackHound reports gaps or no_match, state what is missing and continue only within covered parts. If it lists candidates, read one with get_skill only when it clearly fits the brief.";

function modeFor(client: string): Mode {
  return client === "chatgpt" || client === "gemini" ? "chat" : "mcp";
}

export function AgentSetup({ client, catalogStatus }: { client: string; catalogStatus: ReactNode }) {
  const [selected, setSelected] = useState(client);
  const [mode, setMode] = useState<Mode>(modeFor(client));
  const platform = platforms.find((item) => item.id === selected);

  useEffect(() => {
    setSelected(client);
    setMode(modeFor(client));
  }, [client]);

  return (
    <aside className="kh-mcp-setup" id="connect-agent" aria-labelledby="connect-agent-title">
      <header>
        <p className="kh-mcp-eyebrow"><PlugZap size={16} aria-hidden="true" /> Setup</p>
        <h2 id="connect-agent-title">Connect your agent</h2>
      </header>
      <label className="kh-mcp-client">
        Your client
        <select value={platform?.id ?? ""} onChange={(event) => {
          setSelected(event.target.value);
          setMode(modeFor(event.target.value));
        }}>
          <option value="">Any compatible client</option>
          {platforms.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {platform && <p className="kh-mcp-client-method">{platform.method}</p>}
      <SegmentedControl label="Connection method" value={mode} size="sm" layout="fill"
        onChange={(value) => setMode(value === "chat" ? "chat" : value === "rule" ? "rule" : "mcp")}>
        <SegmentedControlItem value="mcp" label="MCP" />
        <SegmentedControlItem value="chat" label="Chat" />
        <SegmentedControlItem value="rule" label="Project rule" />
      </SegmentedControl>
      {mode === "mcp" && <section className="kh-mcp-setup-view" aria-label="MCP setup">
        <h3>Streamable HTTP</h3>
        <p>Add the endpoint in a remote MCP connector, then ask your agent to call <code>find_kit</code> with your brief.</p>
        <code className="kh-mcp-code">{mcpUrl}</code>
        <CopyButton value={mcpUrl} label="Copy MCP URL" />
        <a href="https://github.com/abrar225/KnackHound/blob/main/docs/WORKFLOWS.md">Local stdio setup <ArrowUpRight size={14} aria-hidden="true" /></a>
      </section>}
      {mode === "chat" && <section className="kh-mcp-setup-view" aria-label="Chat setup">
        <h3>Give your assistant the guide</h3>
        <p>Paste the guide URL and your task into a chat with a browsing assistant.</p>
        <code className="kh-mcp-code">{guideUrl}</code>
        <CopyButton value={guideUrl} label="Copy guide URL" />
        <a href={guideUrl}>Open the agent guide <ArrowUpRight size={14} aria-hidden="true" /></a>
      </section>}
      {mode === "rule" && <section className="kh-mcp-setup-view" aria-label="Project rule">
        <h3>Use KnackHound in your project</h3>
        <p>Paste this instruction into <code>AGENTS.md</code> or <code>CLAUDE.md</code>.</p>
        <details><summary>Read the project rule</summary><p>{projectRule}</p></details>
        <CopyButton value={projectRule} label="Copy project rule" />
      </section>}
      {catalogStatus && <details className="kh-mcp-catalog"><summary>Catalog verification</summary>{catalogStatus}</details>}
    </aside>
  );
}

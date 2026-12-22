import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  env: {
    // Propagate managed archive mode normalization to the bundled server only on Hostinger.
    ...(process.env.KNACKHOUND_HOSTINGER_RUNTIME === "1" ? { KNACKHOUND_HOSTINGER_RUNTIME: "1" } : {}),
    KNACKHOUND_RELEASE: createHash("sha256")
    .update(readFileSync("../lib/task-kit.js")).update(readFileSync("../catalog/search-index/index.json"))
    .update(readFileSync("../lib/nutrition.js"))
    .update(readFileSync("../lib/factual.js"))
    .update(readFileSync("../lib/everyday.js")).update(readFileSync("../lib/kit-cards.js"))
    .update(readFileSync("../lib/upstream-search.js")).update(readFileSync("../lib/intent-contract.js")).digest("hex").slice(0, 10) },
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@modelcontextprotocol/sdk", "mysql2"],
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  outputFileTracingIncludes: {
    "/api/**/*": ["./.work/notices.json", "../LICENSE", "../registry/**/*.json", "../skills/**/*", "../catalog/federated/**/*"],
    "/llms.txt": ["../registry/**/*.json", "../catalog/federated/**/*"],
    "/mcp": ["../registry/**/*.json", "../catalog/federated/**/*"],
    "/skills/[domain]/[slug]": ["../skills/**/*"],
  },
  async headers() {
    return [
      {
        source: "/",
        headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain"' }],
      },
      ...["index.html", "preview.html"].map((file) => ({
        source: `/motion-playbook/${file}`,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      })),
    ];
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default function config(phase: string): NextConfig {
  return {
    ...nextConfig,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}

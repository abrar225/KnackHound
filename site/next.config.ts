import path from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["@modelcontextprotocol/sdk"],
  outputFileTracingRoot: path.resolve(process.cwd(), ".."),
  outputFileTracingIncludes: {
    "/*": ["../LICENSE", "../registry/**/*.json", "../skills/**/*", "../catalog/federated/**/*"],
  },
  async headers() {
    return ["index.html", "preview.html"].map((file) => ({
      source: `/motion-playbook/${file}`,
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }));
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

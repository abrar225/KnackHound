import path from "node:path";
import { put } from "@vercel/blob";
import { after } from "next/server";
import { feedbackDatabase } from "./feedback-db";
import { siteOrigin } from "./seo";

// Embed approved bytes in the server chunk independently of runtime file tracing.
require("../../lib/curated-assets").useNoticeBundle(require("../.work/notices.json"));

// Shared with the public repository's standalone server and CLI.
const { handleRequest } = require("../../lib/kit-http") as {
  handleRequest(request: Request, catalogRoot: string, options: { website: boolean }): Promise<Response>;
};

// The website's feedback store: a private Vercel Blob store (docs/FEEDBACK.md). Nothing is written
// unless the operator sets KNACKHOUND_FEEDBACK_BLOB=1; gap counts also need KNACKHOUND_GAP_COUNTERS=1.
// `after` runs a gap count once the response is sent, so it never delays a card.
const { useBlobStore, useDatabase } = require("../../lib/feedback") as {
  useBlobStore(store: { put: typeof put; defer(task: () => Promise<unknown>): void }): void;
  useDatabase(store: typeof feedbackDatabase & { defer(task: () => Promise<unknown>): void }): void;
};
useBlobStore({ put, defer: (task) => after(task) });
// The Hostinger deployment's MySQL store; used only when the operator sets KNACKHOUND_FEEDBACK_DB=1.
useDatabase({ ...feedbackDatabase, defer: (task) => after(task) });

export function serveKit(request: Request) {
  // Next can normalize the request URL to localhost even for a loopback IP.
  const url = new URL(request.url);
  const authority = request.headers.get("host") || url.host;
  const configured = process.env.KNACKHOUND_ORIGIN || process.env.SKILLKIT_ORIGIN || siteOrigin || (process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL);
  if (configured) {
    const allowed = new URL(configured);
    if (authority !== allowed.host) return new Response("Unknown host.", { status: 403 });
    url.protocol = allowed.protocol;
    url.hostname = allowed.hostname;
    // Assign an empty port explicitly to drop the reverse proxy's internal port.
    url.port = allowed.port;
  } else if (/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(authority)) {
    const loopback = new URL(`${url.protocol}//${authority}`);
    url.hostname = loopback.hostname;
    url.port = loopback.port;
  } else if (authority !== url.host) {
    return new Response("Configure KNACKHOUND_ORIGIN for this host.", { status: 403 });
  }
  return handleRequest(new Request(url, request), path.resolve(process.cwd(), ".."), { website: true });
}

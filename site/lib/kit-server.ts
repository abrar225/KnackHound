import path from "node:path";

// Shared with the public repository's standalone server and CLI.
const { handleRequest } = require("../../lib/kit-http") as {
  handleRequest(request: Request, catalogRoot: string, options: { website: boolean }): Promise<Response>;
};

export function serveKit(request: Request) {
  // Next can normalize the request URL to localhost even for a loopback IP.
  const url = new URL(request.url);
  const authority = request.headers.get("host") || url.host;
  const configured = process.env.KNACKHOUND_ORIGIN || process.env.SKILLKIT_ORIGIN || (process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL);
  if (configured) {
    const allowed = new URL(configured);
    if (authority !== allowed.host) return new Response("Unknown host.", { status: 403 });
    url.protocol = allowed.protocol;
    url.host = allowed.host;
    url.port = allowed.port;
  } else if (/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(authority)) {
    url.host = authority;
  } else if (authority !== url.host) {
    return new Response("Configure KNACKHOUND_ORIGIN for this host.", { status: 403 });
  }
  return handleRequest(new Request(url, request), path.resolve(process.cwd(), ".."), { website: true });
}

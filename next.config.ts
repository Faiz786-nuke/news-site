import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { reporter } from "next/dist/trace/report/index.js";

/**
 * Angel One sends people back with their access in the address. In development Next writes every address
 * to .next-dev/trace, so this takes the access out first. It relies on a part of Next that is not public:
 * after updating Next, open /api/portfolio/callback?auth_token=check and make sure "check" is not in that file.
 */
const CALLBACK = "/api/portfolio/callback";
let quiet = false;
function keepAccessOutOfTrace() {
  if (quiet) return;
  quiet = true;
  const report = reporter.report.bind(reporter);
  reporter.report = (event) => {
    const tags = event.tags as { url?: unknown } | undefined;
    if (typeof tags?.url === "string" && tags.url.includes(CALLBACK)) tags.url = CALLBACK;
    return report(event);
  };
}

export default (phase: string): NextConfig => {
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  if (dev) keepAccessOutOfTrace();
  return {
    // The hosted site has no portfolio: .vercelignore leaves its files out, and this hides the links to it.
    env: { HAS_PORTFOLIO: process.env.VERCEL ? "" : "yes" },
    // The badge sat on top of the phone tab bar. Errors still show without it.
    devIndicators: false,
    // The same address stays out of the terminal.
    logging: { incomingRequests: { ignore: [/\/api\/portfolio\/callback/] } },
    // The dev server keeps its files apart, so a production build cannot replace them while it runs.
    distDir: dev ? ".next-dev" : ".next",
  };
};

import { cpSync, existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

// PDF.js reads PDFs in the browser. Its worker, fonts and image decoders are served by this site, so it works offline.
const from = `${import.meta.dirname}/node_modules/pdfjs-dist`;
const { version } = JSON.parse(readFileSync(`${from}/package.json`, "utf8")) as { version: string };
const to = `${import.meta.dirname}/public/pdfjs/${version}`;
if (!existsSync(to)) {
  for (const folder of ["cmaps", "standard_fonts", "wasm"]) cpSync(`${from}/${folder}`, `${to}/${folder}`, { recursive: true });
  cpSync(`${from}/legacy/build/pdf.worker.min.mjs`, `${to}/pdf.worker.min.mjs`);
}

const nextConfig: NextConfig = {
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  // This folder is its own project inside the repository.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;

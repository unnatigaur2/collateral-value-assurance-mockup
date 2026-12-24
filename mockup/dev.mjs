// `next dev` cannot start under `node --env-file`, so telemetry is switched off here.
process.env.NEXT_TELEMETRY_DISABLED = "1";
process.argv.splice(2, 0, "dev", "-p", "3100", "-H", "127.0.0.1");
await import("./node_modules/next/dist/bin/next");

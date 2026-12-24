// Accept both Next CLI arguments and the managed preview's host/strictPort flags.
import { spawn } from "node:child_process";
const args = process.argv
  .slice(2)
  .filter((a) => a !== "--strictPort")
  .map((a) => (a === "--host" ? "--hostname" : a));
const dev = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", ...args],
  { stdio: "inherit" },
);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => dev.kill(s));
dev.on("exit", (code) => process.exit(code ?? 0));

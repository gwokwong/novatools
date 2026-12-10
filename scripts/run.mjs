import { spawn } from "node:child_process";
import { resolve } from "node:path";

const production = process.argv.includes("--production");
process.env.NODE_ENV = production ? "production" : (process.env.NODE_ENV || "development");
const mode = process.env.NODE_ENV;
// Use Next's file precedence for both processes. Existing environment wins.
for (const file of [`.env.${mode}.local`, ".env.local", `.env.${mode}`, ".env"]) {
  try { process.loadEnvFile(file); } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
process.env.DATA_DIR = resolve(process.env.DATA_DIR || "data");
process.env.GO_API_URL ||= `http://127.0.0.1:${process.env.GO_PORT || "8080"}`;
const apiOnly = process.argv.includes("--api-only");
const options = { stdio: "inherit", env: process.env, detached: process.platform !== "win32" };
const children = [production
  ? spawn(resolve("build/novatools-api"), [], options)
  : spawn("go", ["run", "./cmd/api"], { ...options, cwd: resolve("server") })];
if (!apiOnly) children.push(production
  ? spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "start"], options)
  : spawn("pnpm", ["exec", "next", "dev"], options));
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === "win32") child.kill("SIGTERM");
      else process.kill(-child.pid, "SIGTERM");
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
  process.exitCode = code;
}
for (const child of children) {
  child.on("error", (error) => { console.error(error.message); stop(1); });
  child.on("exit", (code) => stop(code ?? 0));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

import { readFile, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const bundle = resolve("dist/main.js");
const page = resolve("dist/index.html");
const file = await stat(bundle);
if (file.size < 10_000) throw new Error("Build output is unexpectedly small.");
const source = await readFile(bundle, "utf8");
for (const marker of ["Void Lock", "VOID_LOCK", "VoidLockStrict", "VoidLock", "vl-panel"]) {
  if (!source.includes(marker)) throw new Error("Bundle is missing required identity marker: " + marker);
}
await stat(page);
execFileSync(process.execPath, ["--check", bundle], { stdio: "inherit" });
console.info("Void Lock bundle smoke check passed.");

import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const root = resolve(".");
const allowed = new Set(["README.md", "NOTICE", "LICENSE", "PROGRESS.md", "tests/collision/identity.test.ts"]);
const forbidden = [
  /Divine Padlock/i,
  /divinePadlock/i,
  /ULTIMATE_PADLOCK/i,
  /UltimatePadlock/i,
  /ultimate-padlock/i,
  /Lucy Lock/i,
  /lucylock/i,
  /LUCY_[A-Z0-9_]*/i
];
const files = new Set();

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(join(root, dir), { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (["node_modules", "dist", ".git"].includes(entry.name)) continue;
    const full = join(root, dir, entry.name);
    const path = relative(root, full).replaceAll("\\\\", "/");
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!allowed.has(path) && /\\.(ts|js|mjs|json|yml|yaml)$/.test(path)) files.add(path);
  }
}
await walk(".");
const errors = [];
for (const path of files) {
  const contents = await readFile(join(root, path), "utf8");
  for (const expression of forbidden) {
    const match = contents.match(expression);
    if (match) errors.push(path + ": " + match[0]);
  }
}
if (errors.length) {
  for (const error of errors) console.error("Identity collision candidate: " + error);
  process.exitCode = 1;
} else {
  console.info("Identity audit passed (" + files.size + " files checked).");
}

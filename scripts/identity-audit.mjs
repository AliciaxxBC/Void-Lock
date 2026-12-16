import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

const root = resolve(".");
const allowed = new Set(["README.md", "NOTICE", "LICENSE", "PROGRESS.md"]);
const forbidden = [
  ["Divine", " ", "Padlock"].join(""),
  ["Divine", "Padlock"].join(""),
  ["divine", "-", "padlock"].join(""),
  ["DIVINE", "_PADLOCK"].join(""),
  ["Lucy", "Lock"].join(""),
  ["LUCY", "LOCK"].join(""),
  ["divine", "Padlock"].join(""),
  ["ULTIMATE", "_PADLOCK"].join(""),
  ["Ultimate", "Padlock"].join(""),
  ["ultimate", "-", "padlock"].join(""),
  ["Lucy", " ", "Lock"].join(""),
  ["lucy", "lock"].join(""),
  ["LUCY", "_"].join("")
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
    const path = relative(root, full).replaceAll("\\", "/");
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!allowed.has(path) && !path.startsWith("tests/collision/") && /\.(ts|js|mjs|json|yml|yaml)$/.test(path)) files.add(path);
  }
}
await walk(".");
const errors = [];
for (const path of files) {
  const contents = await readFile(join(root, path), "utf8");
  for (const needle of forbidden) {
    if (contents.includes(needle)) errors.push(path + ": " + needle);
  }
}
if (errors.length) {
  for (const error of errors) console.error("Identity collision candidate: " + error);
  process.exitCode = 1;
} else {
  console.info("Identity audit passed (" + files.size + " files checked).");
}

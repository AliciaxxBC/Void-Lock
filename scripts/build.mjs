import { build } from "esbuild";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const out = resolve("dist");
await mkdir(out, { recursive: true });

await build({
  entryPoints: ["src/index.ts"],
  outfile: resolve(out, "main.js"),
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2022"],
  minify: true,
  sourcemap: false,
  legalComments: "none",
  treeShaking: true,
  charset: "utf8",
  loader: { ".svg": "dataurl" },
  logLevel: "info"
});

const page = [
  "<!doctype html>",
  '<html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="theme-color" content="#100c1b">',
  "<title>Void Lock</title></head>",
  '<body style="background:#08070e;color:#eee5fc;font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:12vh auto;padding:24px">',
  '<h1 style="letter-spacing:.14em;color:#d9c0ff">VOID LOCK</h1>',
  "<p>A separate Bondage Club lock addon.</p>",
  '<p>Install with the <a style="color:#caa4ff" href="https://raw.githubusercontent.com/AliciaxxBC/Void-Lock/main/void-lock.user.js">Violentmonkey loader</a>.</p>',
  "</body></html>"
].join("\n");
await writeFile(resolve(out, "index.html"), page);
await copyFile("preview.html", resolve(out, "preview.html"));
console.info("Void Lock bundle written to dist/main.js");

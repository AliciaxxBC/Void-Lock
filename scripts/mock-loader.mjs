import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const loaderPath = "void-lock.user.js";
const loaderSource = await readFile(loaderPath, "utf8");
const headerStart = loaderSource.indexOf("// ==UserScript==");
const headerEnd = loaderSource.indexOf("// ==/UserScript==");
assert.ok(headerStart >= 0 && headerEnd > headerStart, "userscript header boundary markers must exist");
const header = loaderSource.slice(headerStart, headerEnd);
assert.ok(header.includes("@include"), "userscript must include a URL matcher");
assert.doesNotMatch(header, /@require\b/);

const includeLine = header.split("\n").find((line) => line.trim().startsWith("// @include"));
assert.ok(includeLine, "userscript must declare a URL include");
const includeDeclaration = includeLine.slice(includeLine.indexOf("@include") + "@include".length).trim();
assert.ok(includeDeclaration.startsWith("/") && includeDeclaration.lastIndexOf("/") > 0);
const includeText = includeDeclaration.slice(1, includeDeclaration.lastIndexOf("/"));
const urlPattern = new RegExp(includeText);

for (const url of [
  "https://bondageprojects.elementfx.com/R123/",
  "https://www.bondageprojects.elementfx.com/R123/",
  "https://bondage-europe.com/R123/",
  "https://bondage-asia.com/R123/",
  "https://bondageeurope.com/R123/",
  "https://bondageprojects.com/R123/",
  "https://us.bondageprojects.elementfx.com/R123/",
  "https://bondage-asia.com/club/R123/",
  "https://bondageprojects.elementfx.com/R123/?room=1#top",
  "https://bondageprojects.elementfx.com/R/"
]) {
  assert.equal(urlPattern.test(url), true, "must match " + url);
}
for (const url of [
  "https://bondageprojects.elementfx.com/",
  "https://bondageprojects.elementfx.com/changelog.html",
  "https://example.com/R123/",
  "https://bondageprojects.com/changelog.html"
]) {
  assert.equal(urlPattern.test(url), false, "must not match " + url);
}

const bundleSource = [
  "/* " + "x".repeat(10_100) + " */",
  'globalThis.__voidLockMockBundleExecuted = true;',
  "// Void Lock VOID_LOCK VoidLockStrict"
].join("\n");
assert.ok(bundleSource.length >= 10_000);

async function runMock({ nonce = "", responseSource = bundleSource, status = 200 } = {}) {
  const calls = { fetch: [], scripts: [], logs: [], errors: [], policy: [] };
  const page = {
    location: { href: "https://bondageprojects.elementfx.com/R123/" },
    document: {
      readyState: "complete",
      head: null,
      documentElement: { appendChild: (script) => attach(script) },
      createElement: (tag) => {
        assert.equal(tag, "script");
        return { async: false, nonce: "", src: "", textContent: "", onload: null, onerror: null };
      },
      querySelector: (selector) => selector === "script[nonce]" && nonce ? { nonce } : null,
      addEventListener: () => undefined
    },
    console: {
      info: (...args) => calls.logs.push(args),
      warn: (...args) => calls.logs.push(args),
      error: (...args) => calls.errors.push(args)
    },
    fetch: async (url, options) => {
      calls.fetch.push({ url, options });
      return {
        ok: status >= 200 && status < 300,
        status,
        text: async () => responseSource
      };
    },
    setTimeout,
    clearTimeout,
    Promise,
    Symbol,
    Date
  };
  page.globalThis = page;
  page.window = page;
  page.document.head = { appendChild: (script) => attach(script) };
  page.addEventListener = (name, callback) => {
    if (name === "securitypolicyviolation") calls.policy.push(callback);
  };

  function attach(script) {
    calls.scripts.push(script);
    if (script.textContent) {
      vm.runInNewContext(script.textContent, page, { timeout: 1000 });
      script.onload?.();
    } else if (script.src) {
      // A mock external script fetch: the loader must use the exact Pages URL, not a blob URL.
      assert.match(script.src, /^https:\/\/aliciaxxbc\.github\.io\/Void-Lock\/main\.js\?fresh=/);
      script.onload?.();
    } else {
      throw new Error("The loader appended a script without source.");
    }
  }

  vm.runInNewContext(loaderSource, page, { timeout: 1000 });
  await new Promise((resolve) => setTimeout(resolve, 0));
  return { page, calls };
}

const nonceMock = await runMock({ nonce: "mock-nonce-123" });
assert.equal(nonceMock.page.__voidLockMockBundleExecuted, true, "nonce path executes validated source in the mock page");
assert.equal(nonceMock.calls.scripts.length, 1);
assert.equal(nonceMock.calls.scripts[0].nonce, "mock-nonce-123");
assert.equal(nonceMock.calls.fetch.length, 1);
assert.equal(nonceMock.calls.fetch[0].options.cache, "no-store");
assert.ok(nonceMock.calls.logs.some((entry) => entry.includes("Build validated")));
assert.ok(nonceMock.calls.logs.some((entry) => entry.some((part) => String(part).includes("CSP nonce found"))));
assert.ok(nonceMock.calls.logs.some((entry) => entry.some((part) => String(part).includes("Build script loaded"))));

const externalMock = await runMock();
assert.equal(externalMock.calls.scripts.length, 1);
assert.match(externalMock.calls.scripts[0].src, /^https:\/\/aliciaxxbc\.github\.io\/Void-Lock\/main\.js\?fresh=/);
assert.ok(externalMock.calls.logs.some((entry) => entry.some((part) => String(part).includes("No CSP nonce found"))));

const shortMock = await runMock({ responseSource: "too short" });
assert.equal(shortMock.calls.scripts.length, 0, "an undersized build must never execute");
assert.ok(shortMock.calls.errors.length > 0, "undersized build must be reported");

const badStatusMock = await runMock({ status: 404 });
assert.equal(badStatusMock.calls.scripts.length, 0, "an HTTP error must never execute");
assert.ok(badStatusMock.calls.errors.length > 0, "HTTP error must be reported");

console.info("Void Lock mock loader tests passed: release URL match, no @require, nonce/external injection, cache busting, validation and failure reporting.");

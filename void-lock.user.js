// ==UserScript==
// @name         Void Lock
// @namespace    https://github.com/AliciaxxBC/Void-Lock
// @version      0.1.2
// @description  Loads the latest Void Lock build for Bondage Club.
// @author       AliciaxxBC
// @homepageURL   https://github.com/AliciaxxBC/Void-Lock
// @updateURL     https://raw.githubusercontent.com/AliciaxxBC/Void-Lock/main/void-lock.user.js
// @downloadURL   https://raw.githubusercontent.com/AliciaxxBC/Void-Lock/main/void-lock.user.js
// @include      /^https:\/\/(?:[a-z0-9-]+\.)*(?:bondageprojects\.elementfx\.com|bondage-europe\.com|bondageeurope\.com|bondageprojects\.com|bondage-asia\.com)\/(?:club\/)?R[^/?#]*(?:\/.*)?(?:[?#].*)?$/
// @exclude      *://*/changelog.html*
// @run-at       document-end
// @inject-into  page
// @grant        none
// ==/UserScript==

(() => {
  "use strict";

  const PREFIX = "[Void Lock]";
  const BUILD_URL = "https://aliciaxxbc.github.io/Void-Lock/main.js";
  const MIN_BUILD_LENGTH = 10_000;
  const STARTED_KEY = Symbol.for("VOID_LOCK_LOADER_STARTED");

  const log = (stage, ...details) => console.info(PREFIX, stage, ...details);
  const warn = (stage, ...details) => console.warn(PREFIX, stage, ...details);
  const fail = (stage, error) => console.error(PREFIX, stage, error);

  if (globalThis[STARTED_KEY]) {
    log("Already started on this page; skipping duplicate loader.");
    return;
  }
  globalThis[STARTED_KEY] = true;

  function waitForDocument() {
    if (document.head || document.documentElement) return Promise.resolve();
    return new Promise((resolve) => {
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });
  }

  function findNonce() {
    const candidate = document.querySelector("script[nonce]");
    return candidate && typeof candidate.nonce === "string" && candidate.nonce
      ? candidate.nonce
      : "";
  }

  function validateBuild(source) {
    if (typeof source !== "string" || source.length < MIN_BUILD_LENGTH) {
      throw new Error(
        "Build is too small: " + (typeof source === "string" ? source.length : 0) +
        " characters; expected at least " + MIN_BUILD_LENGTH + "."
      );
    }
    if (source.trimStart().startsWith("<!doctype html") || source.trimStart().startsWith("<html")) {
      throw new Error("Pages returned HTML instead of main.js.");
    }
    for (const marker of ["Void Lock", "VOID_LOCK", "VoidLockStrict", "VoidLock"]) {
      if (!source.includes(marker)) {
        throw new Error("Build validation failed; missing marker: " + marker);
      }
    }
  }

  function executeBuild(source, cacheBustedUrl) {
    const script = document.createElement("script");
    script.async = true;

    const nonce = findNonce();
    if (nonce) {
      log("CSP nonce found; executing the validated source with the page nonce.");
      script.nonce = nonce;
      script.textContent = source + "\n//# sourceURL=" + BUILD_URL;
    } else {
      log("No CSP nonce found; loading the validated Pages script by URL.");
      script.src = cacheBustedUrl;
    }

    script.onload = () => log("Build script loaded; startup code has been handed to the game page.");
    script.onerror = (event) => {
      fail(
        "Script execution failed. Check the page CSP (script-src), GitHub Pages availability and browser console.",
        event
      );
    };

    window.addEventListener("error", (event) => {
      const file = typeof event.filename === "string" ? event.filename : "";
      if (file.includes("Void-Lock/main.js") || String(event.message ?? "").includes("Void Lock")) {
        fail("The main bundle raised a page error during startup.", {
          message: event.message,
          filename: file,
          line: event.lineno,
          column: event.colno
        });
      }
    }, true);

    window.addEventListener("securitypolicyviolation", (event) => {
      const blocked = event.blockedURI || "(unknown source)";
      if (blocked.includes("github.io") || blocked.startsWith("blob:") || blocked === "inline") {
        warn("Page CSP blocked script execution.", {
          directive: event.effectiveDirective,
          blockedURI: blocked
        });
      }
    }, { once: true });

    log("Attaching the main bundle to the Bondage Club page.");
    (document.head || document.documentElement).appendChild(script);
  }

  async function start() {
    log("Loader matched", location.href);
    log("Waiting for the document before requesting the latest build.");
    await waitForDocument();

    const cacheBustedUrl = BUILD_URL + "?fresh=" + Date.now();
    log("Fetching latest build", cacheBustedUrl);

    const response = await fetch(cacheBustedUrl, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      mode: "cors"
    });

    log("Build response received", "HTTP", response.status);
    if (!response.ok) throw new Error("Build request failed with HTTP " + response.status + ".");

    const source = await response.text();
    validateBuild(source);
    log("Build validated", source.length + " characters.");

    executeBuild(source, cacheBustedUrl);
  }

  start().catch((error) => {
    fail("Loader could not start Void Lock.", error);
  });
})();

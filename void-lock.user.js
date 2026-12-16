// ==UserScript==
// @name         Void Lock
// @namespace    https://github.com/AliciaxxBC/Void-Lock
// @version      0.1.0
// @description  Loads the latest Void Lock build for Bondage Club.
// @author       AliciaxxBC
// @match        https://bondageprojects.elementfx.com/R/*
// @match        https://www.bondageprojects.elementfx.com/R/*
// @match        https://bondage-europe.com/R/*
// @match        https://bondage-asia.com/R/*
// @match        https://bondageeurope.com/R/*
// @exclude      *://*/changelog.html*
// @run-at       document-end
// @inject-into  page
// @grant        none
// ==/UserScript==

(() => {
  "use strict";
  const buildUrl = "https://aliciaxxbc.github.io/Void-Lock/main.js";
  fetch(buildUrl + "?fresh=" + Date.now(), { cache: "no-store", credentials: "omit" })
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.text();
    })
    .then((source) => {
      if (!source || source.length < 10_000) throw new Error("The latest build was empty or incomplete.");
      const blob = new Blob([source], { type: "text/javascript" });
      const objectUrl = URL.createObjectURL(blob);
      const script = document.createElement("script");
      script.src = objectUrl;
      script.onload = () => URL.revokeObjectURL(objectUrl);
      script.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        console.error("[Void Lock] Could not execute the latest build.");
      };
      (document.head || document.documentElement).appendChild(script);
    })
    .catch((error) => console.error("[Void Lock] Update load failed:", error));
})();

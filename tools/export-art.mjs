// Writes every built-in illustration and the character sheet to illustrations/*.svg
// Usage: node tools/export-art.mjs
import { createRequire } from "module";
import { mkdirSync, writeFileSync } from "fs";
const require = createRequire(import.meta.url);
const A = require("../js/art.js");
const dir = new URL("../illustrations/", import.meta.url);
mkdirSync(dir, { recursive: true });
const font = `<style>@import url('https://fonts.googleapis.com/css2?family=Chewy&amp;family=Gochi+Hand&amp;display=swap');</style>`;
for (const k of A.sceneKeys) {
  const s = A.SCENES[k]();
  const letters = s.letters.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const out = s.art.replace("</svg>", `${font}${letters}</svg>`);
  writeFileSync(new URL(`${k === "cover" ? "cover" : "page-" + k}.svg`, dir), out);
}
writeFileSync(new URL("character-sheet.svg", dir), A.characterSheet());
console.log("wrote illustrations/");

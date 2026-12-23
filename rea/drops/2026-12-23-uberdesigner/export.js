// Writes the style files and the default prompts from template-shelf/shelf-core.js so future sessions can read them without opening the page.
// Run: node export.js
const fs = require("fs"), path = require("path");
const S = require("./template-shelf/shelf-core.js");
fs.mkdirSync(path.join(__dirname, "kits"), { recursive: true });
fs.mkdirSync(path.join(__dirname, "prompts"), { recursive: true });
for (const id of Object.keys(S.KITS)) fs.writeFileSync(path.join(__dirname, "kits", id + ".css"), S.kitCss(id) + "\n" + S.BASE_CSS + "\n");
for (const t of S.T) fs.writeFileSync(path.join(__dirname, "prompts", t.id + ".txt"), S.prompt(t, { kit: "market" }) + "\n");
console.log("kits:", Object.keys(S.KITS).join(", "), "| prompts:", S.T.length);

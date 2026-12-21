// Inlines src/lib/mandana-core.js into the p5 viewer so it stays a single self-contained file.
import { readFileSync, writeFileSync } from "node:fs";

const core = readFileSync(new URL("../src/lib/mandana-core.js", import.meta.url), "utf8").replace(/^export /gm, "");
const tpl = readFileSync(new URL("../docs/art/mandana-viewer.template.html", import.meta.url), "utf8");
if (!tpl.includes("/*MANDANA_CORE*/")) throw new Error("placeholder missing");
writeFileSync(new URL("../docs/art/mandana-viewer.html", import.meta.url), tpl.replace("/*MANDANA_CORE*/", core));
console.log("docs/art/mandana-viewer.html written");

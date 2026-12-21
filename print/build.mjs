// Builds the printed materials: visiting card (front + back) and an A5 poster, as PDF and PNG.
// Usage (from the repo root):
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... PHONE="+91 98290 12345" WHATSAPP=919829012345 node print/build.mjs
// Prices come from the live `packages` table. While PHONE/WHATSAPP are placeholders,
// every page is stamped SAMPLE so it cannot be printed by mistake.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import QRCode from "qrcode";
import { hashSeed, mandana } from "../src/lib/mandana-core.js";
import { tokens } from "../design/tokens.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "out");
mkdirSync(out, { recursive: true });

const PLACEHOLDER = "919999999999";
const WHATSAPP = (process.env.WHATSAPP ?? PLACEHOLDER).replace(/\D/g, "");
const PHONE = process.env.PHONE ?? "+91 99999 99999";
const SAMPLE = WHATSAPP === PLACEHOLDER;

// ---- Data ------------------------------------------------------------------
async function loadPackages() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_ANON_KEY so the printed prices match the website.");
  const res = await fetch(`${url}/rest/v1/packages?select=tier,name_hi,name_en,price,inclusions_hi&active=eq.true&order=sort`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`Could not load packages: HTTP ${res.status}`);
  return res.json();
}

// ---- Palette ---------------------------------------------------------------
// Shared with the website (src/app/globals.css) through design/tokens.mjs.
const GERU = tokens.geru; // fired-earth ground
const LIME = tokens.lime; // slaked-lime line
const PAPER = tokens.paper;
const INK = tokens["accent-strong"]; // print ink: the darkest brand earth

// ---- Mandala as SVG --------------------------------------------------------
function mandalaSvg({ seed, size, color, opacityScale = 1, extraAttrs = "" }) {
  const g = mandana(hashSeed(seed), { size: 600, breath: 0.8 });
  const f = (n) => Math.round(n * 100) / 100;
  const lines = g.lines.map((l) => `<path d="M${l.pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}${l.closed ? "Z" : ""}" stroke-width="${f(l.w * 0.9)}" stroke-opacity="${f(l.o * opacityScale)}"/>`).join("");
  const dots = g.dots.map((d) => `<circle cx="${f(d.x)}" cy="${f(d.y)}" r="${f(d.r * 0.95)}" fill-opacity="${f(d.o * opacityScale)}"/>`).join("");
  return `<svg viewBox="0 0 600 600" width="${size}" height="${size}" ${extraAttrs} fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${lines}<g fill="${color}" stroke="none">${dots}</g></svg>`;
}

const inr = (n) => "₹" + n.toLocaleString("en-IN");
const font = (file) => pathToFileURL(path.join(here, "fonts", file)).href;
const fs = (pkg, file) => pathToFileURL(path.join(here, "..", "node_modules", "@fontsource", pkg, "files", file)).href;

const css = `
@font-face { font-family: Italiana; src: url(${font("Italiana-Regular.ttf")}); }
@font-face { font-family: Instrument; src: url(${font("InstrumentSans-Regular.ttf")}); }
@font-face { font-family: Mono; src: url(${font("DMMono-Regular.ttf")}); }
@font-face { font-family: DevaSerif; font-weight: 700; src: url(${fs("noto-serif-devanagari", "noto-serif-devanagari-devanagari-700-normal.woff2")}); }
@font-face { font-family: DevaSerif; font-weight: 500; src: url(${fs("noto-serif-devanagari", "noto-serif-devanagari-devanagari-500-normal.woff2")}); }
@font-face { font-family: Deva; font-weight: 400; src: url(${fs("noto-sans-devanagari", "noto-sans-devanagari-devanagari-400-normal.woff2")}); }
@font-face { font-family: Deva; font-weight: 500; src: url(${fs("noto-sans-devanagari", "noto-sans-devanagari-devanagari-500-normal.woff2")}); }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; overflow: hidden; }
.abs { position: absolute; }
.label { font-family: Mono; font-size: 4.6pt; letter-spacing: 0.14em; text-transform: uppercase; }
.sample { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none;
  font-family: Mono; letter-spacing: 0.3em; color: rgba(200, 0, 0, 0.55); transform: rotate(-18deg); }
`;

const sampleMark = (size) => (SAMPLE ? `<div class="sample" style="font-size:${size}">SAMPLE · NOT FOR PRINT</div>` : "");

// ---- Visiting card: 89 × 51 mm ------------------------------------------------
function cardFront() {
  return `<div class="sheet" style="width:89mm;height:51mm;background:${GERU};color:${LIME}">
    <div class="abs" style="left:41mm;top:-19mm">${mandalaSvg({ seed: "divya-seva", size: "89mm", color: LIME, opacityScale: 0.62 })}</div>
    <div class="abs" style="left:7mm;top:9.5mm">
      <div style="font-family:DevaSerif,Italiana;font-weight:700;font-size:19pt;line-height:1.15">दिव्य सेवा</div>
      <div style="font-family:Italiana;font-size:8.2pt;letter-spacing:0.42em;margin-top:1.6mm;opacity:.92">DIVYA SEVA</div>
    </div>
    <div class="abs" style="left:7mm;bottom:6.5mm">
      <div style="width:9mm;height:0.25mm;background:${LIME};opacity:.55;margin-bottom:2.2mm"></div>
      <div style="font-family:Deva,Instrument;font-size:6.2pt;opacity:.9">अंतिम यात्रा · तेरहवीं · श्राद्ध</div>
      <div class="label" style="margin-top:1.1mm;opacity:.7">Chittorgarh · 10+ years of service</div>
    </div>
    ${sampleMark("8pt")}
  </div>`;
}

function cardBack(qr) {
  return `<div class="sheet" style="width:89mm;height:51mm;background:${PAPER};color:${INK}">
    <div class="abs" style="left:7mm;top:7mm">
      <div class="label" style="opacity:.6">01 — Helpline · 24 × 7</div>
      <div style="font-family:Instrument;font-size:13pt;letter-spacing:0.03em;font-variant-numeric:tabular-nums;margin-top:1.4mm">${PHONE}</div>
      <div style="font-family:Deva,Instrument;font-size:6.6pt;margin-top:1mm;opacity:.85">किसी भी समय कॉल करें · Call any time</div>
    </div>
    <div class="abs" style="left:7mm;top:27.5mm">
      <div class="label" style="opacity:.6">02 — WhatsApp</div>
      <div style="font-family:Deva,Instrument;font-size:6.6pt;margin-top:1.4mm;line-height:1.45;opacity:.85">स्कैन करें, संदेश भेजें<br><span style="font-family:Instrument">Scan to message us</span></div>
    </div>
    <div class="abs" style="left:7mm;bottom:5.5mm;right:7mm;display:flex;justify-content:space-between;align-items:flex-end">
      <div class="label" style="opacity:.5">Fixed prices · no hidden charges</div>
    </div>
    <div class="abs" style="right:7mm;top:8mm;width:26mm;height:26mm">${qr}</div>
    ${sampleMark("8pt")}
  </div>`;
}

// ---- A5 poster: 148 × 210 mm ---------------------------------------------------
function poster(qr, packages) {
  const roman = ["I", "II", "III", "IV"];
  const cols = packages.map((p, i) => `
    <div style="flex:1;padding-top:3.2mm;border-top:0.25mm solid ${INK}${i ? ";margin-left:5mm" : ""}">
      <div class="label" style="opacity:.55">${roman[i] ?? i + 1} — ${p.name_en}</div>
      <div style="font-family:DevaSerif,Italiana;font-weight:500;font-size:11pt;margin-top:2mm">${p.name_hi}</div>
      <div style="font-family:Instrument;font-size:16pt;margin-top:1.2mm;font-variant-numeric:tabular-nums">${inr(p.price)}</div>
      <div style="font-family:Deva,Instrument;font-size:6.3pt;line-height:1.55;margin-top:2.2mm;opacity:.8">${p.inclusions_hi.slice(0, 4).join("<br>")}</div>
    </div>`).join("");
  return `<div class="sheet" style="width:148mm;height:210mm;background:${PAPER};color:${INK}">
    <div class="abs" style="left:0;top:0;width:148mm;height:90mm;background:${GERU};overflow:hidden">
      <div class="abs" style="left:14mm;top:30mm">${mandalaSvg({ seed: "divya-seva", size: "120mm", color: LIME, opacityScale: 0.7 })}</div>
      <div class="abs" style="left:12mm;top:12mm;color:${LIME}">
        <div style="font-family:DevaSerif,Italiana;font-weight:700;font-size:24pt;line-height:1.1">दिव्य सेवा</div>
        <div style="font-family:Italiana;font-size:10pt;letter-spacing:0.45em;margin-top:2mm;opacity:.92">DIVYA SEVA</div>
      </div>
      <div class="abs label" style="right:12mm;top:13.5mm;color:${LIME};opacity:.7;text-align:right;line-height:1.9">Chittorgarh<br>24 × 7</div>
    </div>
    <div class="abs" style="left:12mm;right:12mm;top:99mm">
      <div style="font-family:DevaSerif,Italiana;font-weight:500;font-size:14.5pt;line-height:1.45">एक कॉल पर, हर संस्कार<br>पूरे सम्मान के साथ।</div>
      <div style="font-family:Instrument;font-size:7.6pt;margin-top:2.2mm;opacity:.75;letter-spacing:0.01em">One call, and every rite is arranged with dignity: pandit, samagri, transport, cremation.</div>
    </div>
    <div class="abs" style="left:12mm;right:12mm;top:126mm;display:flex">${cols}</div>
    <div class="abs" style="left:12mm;right:12mm;bottom:11mm;padding-top:5mm;border-top:0.25mm solid rgba(110,42,18,.25);display:flex;align-items:flex-end;justify-content:space-between">
      <div>
        <div class="label" style="opacity:.55">Helpline · call any time</div>
        <div style="font-family:Instrument;font-size:18pt;letter-spacing:0.03em;font-variant-numeric:tabular-nums;margin-top:1.4mm">${PHONE}</div>
        <div style="font-family:Deva,Instrument;font-size:7pt;margin-top:1.4mm;opacity:.8">तय कीमतें · कोई छुपा शुल्क नहीं</div>
      </div>
      <div style="text-align:center">
        <div style="width:23mm;height:23mm">${qr}</div>
        <div class="label" style="margin-top:1.6mm;opacity:.55">WhatsApp</div>
      </div>
    </div>
    ${sampleMark("16pt")}
  </div>`;
}

// ---- Render ---------------------------------------------------------------
const packages = await loadPackages();
const qrSvg = (await QRCode.toString(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("नमस्ते, मुझे सहायता चाहिए।")}`, {
  type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: INK, light: "#0000" },
})).replace("<svg ", '<svg width="100%" height="100%" ');

const docs = [
  { name: "card-front", w: "89mm", h: "51mm", body: cardFront() },
  { name: "card-back", w: "89mm", h: "51mm", body: cardBack(qrSvg) },
  { name: "poster-a5", w: "148mm", h: "210mm", body: poster(qrSvg, packages) },
];

const browser = await chromium.launch();
for (const d of docs) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css} @page { size: ${d.w} ${d.h}; margin: 0 }</style></head><body>${d.body}</body></html>`;
  const file = path.join(out, `${d.name}.html`);
  writeFileSync(file, html);
  const page = await browser.newPage({ deviceScaleFactor: 4 });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  const box = await page.locator(".sheet").boundingBox();
  await page.setViewportSize({ width: Math.ceil(box.width), height: Math.ceil(box.height) });
  await page.pdf({ path: path.join(out, `${d.name}.pdf`), width: d.w, height: d.h, printBackground: true });
  await page.locator(".sheet").screenshot({ path: path.join(out, `${d.name}.png`) });
  await page.close();
}
// Card front and back as one two-page PDF, ready for a print shop.
const both = path.join(out, "card.html");
writeFileSync(both, `<!doctype html><html><head><meta charset="utf-8"><style>${css} @page { size: 89mm 51mm; margin: 0 } .sheet { page-break-after: always }</style></head><body>${cardFront()}${cardBack(qrSvg)}</body></html>`);
const page = await browser.newPage();
await page.goto(pathToFileURL(both).href);
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: path.join(out, "card.pdf"), width: "89mm", height: "51mm", printBackground: true });
await browser.close();

console.log(`Written to print/out/ (card.pdf, poster-a5.pdf, PNGs)${SAMPLE ? "  ⚠ SAMPLE: set PHONE and WHATSAPP for the real number" : ""}`);

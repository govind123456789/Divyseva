// End-to-end flow against a running app + local Supabase.
// Usage: BASE=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... SHOTS=./shots node tests/e2e.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS ?? "shots";
const EMAIL = process.env.ADMIN_EMAIL;
const PASSWORD = process.env.ADMIN_PASSWORD;
mkdirSync(SHOTS, { recursive: true });

const stamp = Date.now().toString().slice(-6);
const leadName = `Test Parivar ${stamp}`;
const phone = `98${stamp}12`;
const deceasedName = `Ramesh Test ${stamp}`;
const today = new Date(Date.now() + 330 * 60_000);
const deathDate = new Date(today.getTime() - 6 * 86_400_000).toISOString().slice(0, 10);

function step(msg) { console.log("✓", msg); }
async function expectText(page, text) {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: 15_000 });
}

/** A tiny solid-colour PNG for the memorial photo upload. */
function makePng(file) {
  const w = 64, h = 64;
  const crc = (buf) => { let c, crcv = ~0; for (const b of buf) { c = (crcv ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcv = (crcv >>> 8) ^ c; } return ~crcv >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set([200, 150, 110], y * (w * 3 + 1) + 1 + x * 3);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

try {
  // 1. Public site in Hindi and English, enquiry form
  await page.goto(`${BASE}/hi`);
  await expectText(page, "अंतिम यात्रा पैकेज");
  await page.screenshot({ path: path.join(SHOTS, "home-hi.png"), fullPage: true });
  await page.goto(`${BASE}/en`);
  await expectText(page, "Antim Yatra packages");
  await page.screenshot({ path: path.join(SHOTS, "home-en.png"), fullPage: true });
  step("home pages render in hi and en");

  await page.getByRole("link", { name: "Request this package" }).nth(1).click();
  await page.fill("#name", leadName);
  await page.fill("#phone", "12345");
  await page.getByRole("button", { name: "Send request" }).click();
  await expectText(page, "10-digit mobile number");
  await page.fill("#phone", phone);
  await page.fill("#city", "Chittorgarh");
  await page.getByRole("button", { name: "Send request" }).click();
  await expectText(page, "We will call you within 5 minutes");
  step("enquiry validated and submitted");

  // 2. Admin: login, lead → booking
  await page.goto(`${BASE}/admin`);
  await page.waitForURL(/\/admin\/login/);
  await page.fill("#email", EMAIL);
  await page.fill("#password", "wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expectText(page, "Wrong email or password");
  await page.fill("#email", EMAIL);
  await page.fill("#password", PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/admin`);
  await expectText(page, leadName);
  step("admin login; new lead visible on dashboard");

  await page.goto(`${BASE}/admin/vendors`);
  for (const [name, area] of [[`Pt. Sharma ${stamp}`, "Senthi"], [`Pt. Joshi ${stamp}`, "Kumbha Nagar"]]) {
    await page.fill('input[name="name"]', name);
    await page.fill('input[name="phone"]', "9829000000");
    await page.fill('input[name="area"]', area);
    await page.getByRole("button", { name: "Add" }).click();
    await expectText(page, name);
  }
  step("two pandits added");

  await page.goto(`${BASE}/admin/leads`);
  const leadCard = page.locator(".card", { hasText: leadName });
  await expectText(page, "Package: Standard");
  await leadCard.getByRole("button", { name: "Convert to booking" }).click();
  await page.waitForURL(/\/admin\/families\//);
  await expectText(page, "antim_yatra");
  const familyUrl = page.url();
  step("lead converted to family + booking");

  await page.goto(`${BASE}/admin/bookings`);
  const booking = page.locator("form.card", { hasText: leadName });
  await booking.locator('select[name="pandit_id"]').selectOption({ label: `Pt. Sharma ${stamp} (Senthi)` });
  await booking.locator('select[name="backup_pandit_id"]').selectOption({ label: `Pt. Joshi ${stamp} (Kumbha Nagar)` });
  await booking.locator('input[name="advance_paid"]').fill("5000");
  await booking.getByRole("button", { name: "Save" }).click();
  await page.locator("form.card", { hasText: leadName }).getByText("Due ₹6,000").waitFor();
  if (await page.locator("form.card", { hasText: leadName }).getByText("Needs pandit + backup").count()) throw new Error("pandit warning still shown");
  step("pandit + backup assigned, advance recorded");

  // 3. Record death → tithi + reminders
  await page.goto(familyUrl);
  const deathForm = page.locator("form", { hasText: "Record a death" });
  await deathForm.locator('input[name="name"]').fill(deceasedName);
  await deathForm.locator('input[name="relation"]').fill("father");
  await deathForm.locator('input[name="death_date"]').fill(deathDate);
  await deathForm.getByRole("button", { name: "Save" }).click();
  await expectText(page, "Terahvi (13th day)");
  await expectText(page, "Barsi (1st anniversary)");
  await expectText(page, "Pitru Paksha shraddh");
  await expectText(page, "Paksha,");
  step(`death recorded (${deathDate}); tithi and 3 reminders created`);

  // 4. Memorial: publishing blocked until consent
  const memForm = page.locator("form", { hasText: "Memorial page" });
  if (!(await memForm.locator('input[name="published"]').isDisabled())) throw new Error("publish should be disabled without consent");
  await page.locator('input[name="consent_memorial"]').check();
  await page.getByRole("button", { name: "Save family" }).click();
  await page.waitForTimeout(800);
  await page.reload();
  const photo = path.join(SHOTS, "photo.png");
  makePng(photo);
  const memForm2 = page.locator("form", { hasText: "Memorial page" });
  await memForm2.locator('input[name="name_en"]').fill("Ramesh Test");
  await memForm2.locator('textarea[name="life_story"]').fill("उन्होंने 40 वर्षों तक चित्तौड़गढ़ में अध्यापन किया।\nHe taught in Chittorgarh for 40 years.");
  await memForm2.locator('input[name="photo"]').setInputFiles(photo);
  await memForm2.locator('input[name="published"]').check();
  await memForm2.getByRole("button", { name: "Create memorial" }).click();
  const link = page.locator('a[href^="/hi/memorial/"]').first();
  await link.waitFor();
  const memorialPath = await link.getAttribute("href");
  await page.screenshot({ path: path.join(SHOTS, "admin-family.png"), fullPage: true });
  step(`memorial published at ${memorialPath}`);

  await page.goto(`${BASE}/admin`);
  await expectText(page, deceasedName);
  await page.screenshot({ path: path.join(SHOTS, "admin-dashboard.png"), fullPage: true });
  const wa = await page.locator("tr", { hasText: deceasedName }).getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  if (!wa?.includes("wa.me/91") || !decodeURIComponent(wa).includes("तेरहवीं")) throw new Error("bad WhatsApp reminder link: " + wa);
  step("terahvi reminder due this week, with Hindi WhatsApp message");

  // 5. Public memorial + condolence moderation (anonymous visitor)
  const visitor = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const vp = await visitor.newPage();
  await vp.goto(`${BASE}${memorialPath}`);
  await expectText(vp, deceasedName);
  await expectText(vp, "विनम्र श्रद्धांजलि");
  await vp.fill("#c-name", "Suresh");
  await vp.fill("#c-msg", "ओम शांति। Ramesh ji will be missed.");
  await vp.getByRole("button", { name: "भेजें" }).click();
  await expectText(vp, "परिवार की स्वीकृति");
  await vp.reload();
  if (await vp.getByText("Ramesh ji will be missed").count()) throw new Error("unapproved condolence is visible");
  step("condolence submitted, hidden until approval");

  await page.goto(familyUrl);
  await page.getByRole("button", { name: "Approve" }).click();
  await page.waitForTimeout(800);
  await vp.reload();
  await expectText(vp, "Ramesh ji will be missed");
  await vp.screenshot({ path: path.join(SHOTS, "memorial-mobile.png"), fullPage: true });
  await vp.goto(`${BASE}${memorialPath.replace("/hi/", "/en/")}`);
  await expectText(vp, "In loving memory");
  step("approved condolence visible; memorial works in en");

  if (errors.length) throw new Error("Page errors: " + errors.join("; "));
  console.log("\nALL STEPS PASSED");
} catch (e) {
  await page.screenshot({ path: path.join(SHOTS, "failure.png"), fullPage: true }).catch(() => {});
  console.error("✗ FAILED:", e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

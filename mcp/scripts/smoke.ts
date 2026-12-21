/**
 * Self-check: starts the built server over stdio, calls every tool, exits non-zero on failure.
 * Needs a database with at least one family that has a recorded death (the app's e2e test creates one).
 * Run: npm run build && SUPABASE_URL=... SUPABASE_ANON_KEY=... DIVYA_ADMIN_EMAIL=... DIVYA_ADMIN_PASSWORD=... npm run smoke
 */
import { strict as assert } from "node:assert";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const env = Object.fromEntries(
  ["SUPABASE_URL", "SUPABASE_ANON_KEY", "DIVYA_ADMIN_EMAIL", "DIVYA_ADMIN_PASSWORD"].map((k) => [k, process.env[k] ?? ""]),
);
const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command: "node", args: ["dist/index.js"], env: { ...getDefaultEnvironment(), ...env } }));

type Result = { content: { type: string; text: string }[]; isError?: boolean; structuredContent?: Record<string, unknown> };
const call = async (name: string, args: Record<string, unknown> = {}) => (await client.callTool({ name, arguments: args })) as Result;
const ok = (r: Result, label: string) => {
  assert.ok(!r.isError, `${label} returned an error: ${r.content[0]?.text}`);
  console.log(`✓ ${label}`);
  return r;
};

const { tools } = await client.listTools();
assert.deepEqual(tools.map((t) => t.name).sort(), [
  "divya_get_family", "divya_list_bookings_needing_attention", "divya_list_due_reminders", "divya_list_leads",
  "divya_panchang", "divya_ritual_dates", "divya_search_families", "divya_set_lead_status", "divya_set_reminder_status",
]);
console.log(`✓ ${tools.length} tools listed`);

const p = ok(await call("divya_panchang", { date: "2024-11-01", response_format: "json" }), "panchang");
assert.equal(p.structuredContent?.tithi, 30, "Diwali 2024 should be Amavasya");
assert.match(String(p.structuredContent?.label_hi), /अमावस्या/);

const rd = ok(await call("divya_ritual_dates", { death_date: "2024-11-01", response_format: "json" }), "ritual dates");
const rituals = rd.structuredContent?.rituals as { kind: string; date: string }[];
assert.deepEqual(rituals.map((r) => [r.kind, r.date]), [["terahvi", "2024-11-13"], ["barsi", "2025-10-21"], ["shraddh", "2026-10-10"]]);

const rem = ok(await call("divya_list_due_reminders", { days_ahead: 400, response_format: "json" }), "list reminders");
const reminders = rem.structuredContent?.reminders as { reminder_id: string; whatsapp_link: string | null; family_id: string }[];
assert.ok(reminders.length > 0, "expected pending reminders (run the app e2e test first)");
assert.ok(reminders.some((r) => r.whatsapp_link?.startsWith("https://wa.me/91")));

const page1 = ok(await call("divya_list_due_reminders", { days_ahead: 400, limit: 1 }), "reminder pagination (markdown)");
if (reminders.length > 1) assert.match(page1.content[0].text, /offset=1/);

const target = reminders[0];
ok(await call("divya_set_reminder_status", { reminder_id: target.reminder_id, status: "sent" }), "mark reminder sent");
const after = ok(await call("divya_get_family", { family_id: target.family_id }), "get family");
assert.match(after.content[0].text, new RegExp(`sent \\(reminder ${target.reminder_id}\\)`));
ok(await call("divya_set_reminder_status", { reminder_id: target.reminder_id, status: "pending" }), "restore reminder to pending");

const fam = ok(await call("divya_get_family", { family_id: target.family_id, response_format: "json" }), "get family (json)");
const name = String(fam.structuredContent?.contact_name);
const found = ok(await call("divya_search_families", { query: name.slice(0, 8), response_format: "json" }), "search families");
assert.ok((found.structuredContent?.families as { family_id: string }[]).some((f) => f.family_id === target.family_id));

ok(await call("divya_list_leads", { status: "converted" }), "list leads");
ok(await call("divya_list_bookings_needing_attention", { within_days: 30 }), "bookings needing attention");

const bad = await call("divya_get_family", { family_id: "00000000-0000-4000-8000-000000000000" });
assert.ok(bad.isError && /no matching record/.test(bad.content[0].text), "unknown family should give an actionable error");
const invalid = await call("divya_panchang", { date: "1 Nov 2024" });
assert.ok(invalid.isError, "bad date should fail validation");
console.log("✓ error paths are actionable");

await client.close();
console.log("\nSMOKE TEST PASSED");

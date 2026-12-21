#!/usr/bin/env node
/**
 * Divya Seva MCP server (stdio).
 * Lets an assistant run day-to-day operations: today's ritual reminders, new leads,
 * bookings that still need a pandit or payment, family lookups, and Hindu calendar dates.
 */
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { check, checkEnv, checkOne, db } from "./db.ts";
import { addDays, formatPanchang, panchangFor, remindersForDeath } from "../../src/lib/panchang.ts";
import { REMINDER_LABEL, deathTithiLabel, reminderWhatsApp, todayIST } from "../../src/lib/admin.ts";

const CHARACTER_LIMIT = 25_000;

enum ResponseFormat {
  MARKDOWN = "markdown",
  JSON = "json",
}

const formatArg = z.enum(ResponseFormat).default(ResponseFormat.MARKDOWN)
  .describe("'markdown' for readable text, 'json' for structured data");
const limitArg = z.number().int().min(1).max(100).default(25).describe("Maximum number of items to return");
const offsetArg = z.number().int().min(0).default(0).describe("Number of items to skip, for pagination");
const dateArg = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

type Text = { content: { type: "text"; text: string }[]; structuredContent?: Record<string, unknown> };

/**
 * Builds a page of results in the requested format, dropping items (never cutting text)
 * until it fits under CHARACTER_LIMIT.
 */
function page<T>(
  items: T[],
  total: number,
  offset: number,
  format: ResponseFormat,
  key: string,
  toMarkdown: (item: T) => string,
  heading: string,
): Text {
  const render = (list: T[]): Text => {
    const next = offset + list.length;
    const hasMore = total > next;
    if (format === ResponseFormat.JSON) {
      const data = { total, count: list.length, offset, [key]: list, has_more: hasMore, ...(hasMore ? { next_offset: next } : {}) };
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data };
    }
    const lines = [`# ${heading}`, `${total} total, showing ${list.length} from offset ${offset}.`, "", ...list.map(toMarkdown)];
    if (!list.length) lines.push("Nothing found.");
    if (hasMore) lines.push("", `More results: call again with offset=${next}.`);
    return { content: [{ type: "text", text: lines.join("\n") }] };
  };
  let list = items;
  let out = render(list);
  while (list.length > 1 && out.content[0].text.length > CHARACTER_LIMIT) {
    list = list.slice(0, Math.ceil(list.length / 2));
    out = render(list);
  }
  return out;
}

function single(format: ResponseFormat, data: Record<string, unknown>, markdown: string): Text {
  return format === ResponseFormat.JSON
    ? { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data }
    : { content: [{ type: "text", text: markdown }] };
}

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const ist = (ts: string | null) =>
  ts ? new Date(ts).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "not scheduled";

// One line: the typed query parser in supabase-js does not accept line breaks.
const FAMILY_SELECT = "id, contact_name, phone, city, address, notes, consent_memorial, consent_reminders, deceased(id, name, relation, death_date, death_tithi, death_amanta_month, reminders(id, kind, due_date, status), memorials(slug, published, expires_at)), bookings(id, type, status, scheduled_at, amount, advance_paid)";

function createServer(): McpServer {
  const server = new McpServer({ name: "divya-seva-mcp-server", version: "1.0.0" });

  // ---- Reminders ----------------------------------------------------------
  server.registerTool(
    "divya_list_due_reminders",
    {
      title: "List due ritual reminders",
      description: `List ritual reminders (terahvi, barsi, Pitru Paksha shraddh) due soon, with the family contact and a prefilled Hindi WhatsApp link.

Dates are in IST. Families who declined reminders are listed with whatsapp_link null; do not message them.
Examples:
  - "Which families should we remind this week?" -> days_ahead=7
  - "Anything overdue we forgot?" -> days_ahead=0, include_overdue=true
After sending a reminder, call divya_set_reminder_status with status "sent".`,
      inputSchema: z.strictObject({
        days_ahead: z.number().int().min(0).max(400).default(7).describe("Include reminders due from today up to this many days ahead"),
        include_overdue: z.boolean().default(true).describe("Also include pending reminders whose date has passed (up to 30 days back)"),
        status: z.enum(["pending", "sent", "booked", "skipped"]).default("pending").describe("Reminder status to list"),
        limit: limitArg,
        offset: offsetArg,
        response_format: formatArg,
      }),
      annotations: READ,
    },
    async ({ days_ahead, include_overdue, status, limit, offset, response_format }) => {
      const today = todayIST();
      const from = include_overdue ? addDays(today, -30) : today;
      const res = await (await db()).from("reminders")
        .select("id, kind, due_date, status, deceased!inner(id, name, death_tithi, death_amanta_month, families!inner(id, contact_name, phone, consent_reminders))", { count: "exact" })
        .eq("status", status).gte("due_date", from).lte("due_date", addDays(today, days_ahead))
        .order("due_date").range(offset, offset + limit - 1);
      const rows = check(res, "Listing reminders") ?? [];
      const items = rows.map((r) => {
        const d = r.deceased;
        const f = d.families;
        return {
          reminder_id: r.id,
          kind: r.kind,
          kind_label: REMINDER_LABEL[r.kind] ?? r.kind,
          due_date: r.due_date,
          overdue: r.due_date < today,
          status: r.status,
          deceased_name: d.name,
          death_tithi: deathTithiLabel(d.death_tithi, d.death_amanta_month),
          family_id: f.id,
          contact_name: f.contact_name,
          phone: f.phone,
          whatsapp_link: f.consent_reminders
            ? reminderWhatsApp(f.phone, f.contact_name, d.name, r.kind, r.due_date, d.death_tithi, d.death_amanta_month)
            : null,
        };
      });
      return page(items, res.count ?? items.length, offset, response_format, "reminders", (i) =>
        `- **${i.due_date}**${i.overdue ? " (OVERDUE)" : ""}: ${i.kind_label} of ${i.deceased_name} (${i.death_tithi})\n  Family: ${i.contact_name}, ${i.phone} (family ${i.family_id})\n  Reminder ID: ${i.reminder_id} · ${i.whatsapp_link ? `[WhatsApp](${i.whatsapp_link})` : "No reminder consent: do not message"}`,
        `Reminders (${status})`);
    },
  );

  server.registerTool(
    "divya_set_reminder_status",
    {
      title: "Update a reminder's status",
      description: `Mark a ritual reminder as sent, booked (the family booked the ritual), skipped, or back to pending.
Use the reminder_id from divya_list_due_reminders or divya_get_family. Returns the updated reminder.`,
      inputSchema: z.strictObject({
        reminder_id: z.uuid().describe("Reminder ID"),
        status: z.enum(["pending", "sent", "booked", "skipped"]).describe("New status"),
      }),
      annotations: WRITE,
    },
    async ({ reminder_id, status }) => {
      const row = checkOne(await (await db()).from("reminders")
        .update({ status, sent_at: status === "sent" ? new Date().toISOString() : null })
        .eq("id", reminder_id).select("id, kind, due_date, status").single(), "Updating reminder");
      return { content: [{ type: "text", text: `Reminder ${row.id} (${REMINDER_LABEL[row.kind]}, ${row.due_date}) is now "${row.status}".` }] };
    },
  );

  // ---- Leads --------------------------------------------------------------
  server.registerTool(
    "divya_list_leads",
    {
      title: "List website enquiries",
      description: `List enquiries from the website, newest first. New leads should be called within 5 minutes.
Examples: "Any new enquiries?" -> status="new". Converting a lead into a booking is done in the admin panel (/admin/leads).`,
      inputSchema: z.strictObject({
        status: z.enum(["new", "contacted", "converted", "closed"]).default("new").describe("Lead status to list"),
        limit: limitArg,
        offset: offsetArg,
        response_format: formatArg,
      }),
      annotations: READ,
    },
    async ({ status, limit, offset, response_format }) => {
      const res = await (await db()).from("leads")
        .select("id, name, phone, city, service, message, status, created_at, packages(name_en, price)", { count: "exact" })
        .eq("status", status).order("created_at", { ascending: false }).range(offset, offset + limit - 1);
      const items = (check(res, "Listing leads") ?? []).map((l) => ({
        lead_id: l.id, name: l.name, phone: l.phone, city: l.city, service: l.service, message: l.message,
        package: l.packages ? `${l.packages.name_en} (${inr(l.packages.price)})` : null, status: l.status, created_at: l.created_at,
      }));
      return page(items, res.count ?? items.length, offset, response_format, "leads", (l) =>
        `- **${l.name}**, ${l.phone}${l.city ? `, ${l.city}` : ""}: ${l.service}${l.package ? `, ${l.package}` : ""} · ${ist(l.created_at)}\n  Lead ID: ${l.lead_id}${l.message ? `\n  "${l.message}"` : ""}`,
        `Leads (${status})`);
    },
  );

  server.registerTool(
    "divya_set_lead_status",
    {
      title: "Update a lead's status",
      description: `Mark a website enquiry as contacted or closed (or back to new). To turn a lead into a booking, use the admin panel instead.`,
      inputSchema: z.strictObject({
        lead_id: z.uuid().describe("Lead ID from divya_list_leads"),
        status: z.enum(["new", "contacted", "closed"]).describe("New status"),
      }),
      annotations: WRITE,
    },
    async ({ lead_id, status }) => {
      const row = checkOne(await (await db()).from("leads").update({ status }).eq("id", lead_id).select("id, name, status").single(), "Updating lead");
      return { content: [{ type: "text", text: `Lead ${row.name} (${row.id}) is now "${row.status}".` }] };
    },
  );

  // ---- Bookings -----------------------------------------------------------
  server.registerTool(
    "divya_list_bookings_needing_attention",
    {
      title: "Bookings that need attention",
      description: `List open bookings (confirmed or in progress) that are unscheduled or due within the next N days and still have a problem: no pandit, no backup pandit, or an unpaid balance.
Every booking needs a pandit AND a backup pandit. Example: "What could go wrong tomorrow?" -> within_days=1.`,
      inputSchema: z.strictObject({
        within_days: z.number().int().min(0).max(60).default(3).describe("Look at bookings scheduled up to this many days ahead (unscheduled ones are always included)"),
        response_format: formatArg,
      }),
      annotations: READ,
    },
    async ({ within_days, response_format }) => {
      const until = new Date(Date.now() + (within_days + 1) * 86_400_000).toISOString();
      const rows = check(await (await db()).from("bookings")
        .select("id, type, status, scheduled_at, amount, advance_paid, pandit_id, backup_pandit_id, families(id, contact_name, phone), deceased(name)")
        .in("status", ["confirmed", "in_progress"])
        .or(`scheduled_at.is.null,scheduled_at.lte.${until}`)
        .order("scheduled_at", { ascending: true, nullsFirst: true }), "Listing bookings") ?? [];
      const items = rows.map((b) => {
        const problems = [
          !b.pandit_id && "no pandit",
          !b.backup_pandit_id && "no backup pandit",
          b.amount > b.advance_paid && `balance due ${inr(b.amount - b.advance_paid)}`,
          !b.scheduled_at && "not scheduled",
        ].filter(Boolean) as string[];
        return {
          booking_id: b.id, type: b.type, status: b.status, scheduled_at: b.scheduled_at, problems,
          deceased_name: b.deceased?.name ?? null, family_id: b.families?.id, contact_name: b.families?.contact_name, phone: b.families?.phone,
        };
      }).filter((b) => b.problems.length);
      return page(items, items.length, 0, response_format, "bookings", (b) =>
        `- **${b.type}**${b.deceased_name ? ` for ${b.deceased_name}` : ""}: ${ist(b.scheduled_at)}\n  ${b.contact_name}, ${b.phone} · Problems: ${b.problems.join(", ")}\n  Booking ID: ${b.booking_id} (assign pandits at /admin/bookings)`,
        `Bookings needing attention (next ${within_days} days)`);
    },
  );

  // ---- Families -----------------------------------------------------------
  server.registerTool(
    "divya_search_families",
    {
      title: "Search families",
      description: `Find families by contact name or phone number. Returns family IDs for divya_get_family.
Examples: "Find the Sharma family" -> query="Sharma"; "Who is 98290 12345?" -> query="9829012345".`,
      inputSchema: z.strictObject({
        query: z.string().min(2).max(80).describe("Part of the contact name, or phone digits"),
        limit: limitArg,
        offset: offsetArg,
        response_format: formatArg,
      }),
      annotations: READ,
    },
    async ({ query, limit, offset, response_format }) => {
      const name = query.replace(/[%,()*]/g, "").trim();
      const digits = query.replace(/\D/g, "");
      const filter = [`contact_name.ilike.%${name}%`, ...(digits.length >= 4 ? [`phone.ilike.%${digits}%`] : [])].join(",");
      const res = await (await db()).from("families")
        .select("id, contact_name, phone, city, deceased(name, death_date)", { count: "exact" })
        .or(filter).order("created_at", { ascending: false }).range(offset, offset + limit - 1);
      const items = (check(res, "Searching families") ?? []).map((f) => ({
        family_id: f.id, contact_name: f.contact_name, phone: f.phone, city: f.city,
        deceased: f.deceased.map((d) => ({ name: d.name, death_date: d.death_date })),
      }));
      return page(items, res.count ?? items.length, offset, response_format, "families", (f) =>
        `- **${f.contact_name}**, ${f.phone}${f.city ? `, ${f.city}` : ""} (family ${f.family_id})${f.deceased.length ? `\n  Remembering: ${f.deceased.map((d) => `${d.name} (died ${d.death_date})`).join("; ")}` : ""}`,
        `Families matching "${query}"`);
    },
  );

  server.registerTool(
    "divya_get_family",
    {
      title: "Get a family's full record",
      description: `Everything about one family: contact, consents, each person who died (with death tithi), their ritual reminders, memorial page, and all bookings. Use divya_search_families to find the family_id.`,
      inputSchema: z.strictObject({ family_id: z.uuid().describe("Family ID"), response_format: formatArg }),
      annotations: READ,
    },
    async ({ family_id, response_format }) => {
      const f = checkOne(await (await db()).from("families").select(FAMILY_SELECT).eq("id", family_id).single(), "Loading family");
      const data = {
        ...f,
        deceased: f.deceased.map((d) => ({ ...d, death_tithi_label: deathTithiLabel(d.death_tithi, d.death_amanta_month) })),
      };
      const md = [
        `# ${f.contact_name} (family ${f.id})`,
        `- Phone: ${f.phone}${f.city ? ` · ${f.city}` : ""}`,
        `- Consent: memorial page ${f.consent_memorial ? "yes" : "no"}, reminders ${f.consent_reminders ? "yes" : "no"}`,
        ...(f.notes ? [`- Notes: ${f.notes}`] : []),
        ...data.deceased.flatMap((d) => [
          "", `## ${d.name}${d.relation ? ` (${d.relation})` : ""}`,
          `- Died ${d.death_date} · Tithi: ${d.death_tithi_label}`,
          ...(d.memorials ? [`- Memorial: /hi/memorial/${d.memorials.slug} (${d.memorials.published ? `published until ${d.memorials.expires_at}` : "draft"})`] : []),
          ...[...d.reminders].sort((a, b) => a.due_date.localeCompare(b.due_date)).map((r) => `- ${r.due_date}: ${REMINDER_LABEL[r.kind]} · ${r.status} (reminder ${r.id})`),
        ]),
        "", "## Bookings",
        ...(f.bookings.length ? f.bookings.map((b) => `- ${b.type} · ${b.status} · ${ist(b.scheduled_at)} · ${inr(b.amount)} (paid ${inr(b.advance_paid)})`) : ["None"]),
      ].join("\n");
      return single(response_format, data, md);
    },
  );

  // ---- Hindu calendar -----------------------------------------------------
  server.registerTool(
    "divya_panchang",
    {
      title: "Tithi for a date",
      description: `Hindu calendar for a date at Chittorgarh sunrise: tithi, paksha and month (Purnimanta, the Rajasthan convention), in Hindi and English.
Example: a family asks "what tithi is 5 March?" -> date="2027-03-05".`,
      inputSchema: z.strictObject({ date: dateArg.describe("Date, YYYY-MM-DD"), response_format: formatArg }),
      annotations: { ...READ, openWorldHint: false },
    },
    async ({ date, response_format }) => {
      const p = panchangFor(date);
      const data = {
        date, tithi: p.tithi, paksha: p.paksha, adhik: p.adhik,
        label_en: formatPanchang(p, "en"), label_hi: formatPanchang(p, "hi"),
        sunrise_ist: p.sunrise.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }),
      };
      return single(response_format, data, `**${date}**: ${data.label_en} (${data.label_hi}) · sunrise ${data.sunrise_ist}`);
    },
  );

  server.registerTool(
    "divya_ritual_dates",
    {
      title: "Ritual dates after a death",
      description: `Calculate the death tithi and the dates of terahvi (13th day), barsi (first anniversary by tithi) and the first Pitru Paksha shraddh, without saving anything.
Use it to answer a family's question on the phone. Recording the death in the admin panel creates these reminders automatically.`,
      inputSchema: z.strictObject({ death_date: dateArg.describe("Date of death, YYYY-MM-DD"), response_format: formatArg }),
      annotations: { ...READ, openWorldHint: false },
    },
    async ({ death_date, response_format }) => {
      const { panchang, reminders } = remindersForDeath(death_date);
      const data = {
        death_date,
        death_tithi_en: formatPanchang(panchang, "en"),
        death_tithi_hi: formatPanchang(panchang, "hi"),
        rituals: reminders.map((r) => ({ kind: r.kind, label: REMINDER_LABEL[r.kind], date: r.due_date, tithi_en: formatPanchang(panchangFor(r.due_date), "en") })),
      };
      const md = [`**Death on ${death_date}**: ${data.death_tithi_en} (${data.death_tithi_hi})`, ...data.rituals.map((r) => `- ${r.label}: **${r.date}** (${r.tithi_en})`)].join("\n");
      return single(response_format, data, md);
    },
  );

  return server;
}

const envError = checkEnv();
if (envError) {
  console.error(`divya-seva-mcp-server: ${envError}`);
  process.exit(1);
}
serveStdio(createServer);
console.error("divya-seva-mcp-server running on stdio");

# divya-seva-mcp-server

MCP server (stdio) for running Divya Seva day to day from Claude or any MCP client.

| Tool | What it does |
|---|---|
| `divya_list_due_reminders` | Terahvi / barsi / shraddh reminders due soon, with a prefilled Hindi WhatsApp link |
| `divya_set_reminder_status` | Mark a reminder sent, booked, skipped or pending |
| `divya_list_leads` / `divya_set_lead_status` | Website enquiries and their follow-up status |
| `divya_list_bookings_needing_attention` | Open bookings missing a pandit, a backup pandit, a schedule or payment |
| `divya_search_families` / `divya_get_family` | Find a family and see everything about it |
| `divya_panchang` | Tithi, paksha and month for any date (Chittorgarh sunrise) |
| `divya_ritual_dates` | Terahvi, barsi and Pitru Paksha dates for a death date, without saving |

It signs in as a Divya Seva **admin user** with the public anon key, so the database's row-level security applies. It never uses the service-role key.

## Build and check
```bash
npm install
npm run build
SUPABASE_URL=... SUPABASE_ANON_KEY=... DIVYA_ADMIN_EMAIL=... DIVYA_ADMIN_PASSWORD=... npm run smoke
```

## Use from Claude Code
```bash
claude mcp add divya-seva \
  -e SUPABASE_URL=https://<project>.supabase.co -e SUPABASE_ANON_KEY=<anon key> \
  -e DIVYA_ADMIN_EMAIL=<admin email> -e DIVYA_ADMIN_PASSWORD=<password> \
  -- node /path/to/divya-seva/mcp/dist/index.js
```
Then ask things like "Which families should we remind this week?" or "What tithi is 5 March?".

`evaluation.xml` has 10 questions with verified answers, for checking how well a model uses these tools.

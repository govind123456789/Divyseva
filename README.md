# Divya Seva (दिव्य सेवा)

Bilingual (Hindi/English) website and admin panel for Antim Yatra bookings, memorial pages and Shraddh/tithi reminders.

## Stack
Next.js 15 + Tailwind, Supabase (Postgres, Auth, Storage), next-intl, astronomy-engine (tithi).

## Run locally
```bash
npm install
npx supabase start            # needs Docker; applies migrations + seed
cp .env.example .env.local    # fill NEXT_PUBLIC_SUPABASE_ANON_KEY from `npx supabase status`
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<service key> node scripts/create-admin.mjs you@example.com 'password'
npm run dev                   # site: /hi, /en   admin: /admin
```

## Tests
```bash
npx vitest run                # panchang (tithi, barsi, Pitru Paksha) against known festival dates
BASE=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... node tests/e2e.mjs   # full browser flow
```

## Where things are
- `src/lib/panchang.ts`: tithi at Chittorgarh sunrise, Purnimanta months, adhik maas, barsi and Pitru Paksha dates
- `supabase/migrations/`: schema, row-level security, memorial consent trigger
- `supabase/seed.sql`: package prices (**placeholders: set real prices before launch**)
- `src/app/[locale]/`: public site and memorial pages; `src/app/admin/`: admin panel

## Before going live
1. Create a Supabase project, run `npx supabase link` and `npx supabase db push`
2. Set real prices in `packages`, the business phone/WhatsApp in env vars
3. Deploy to Vercel with the same env vars; create the admin with the script

## Hosting (Vercel or any host)
- Set these in the host's environment variables (Vercel: Settings → Environment Variables), then redeploy:
  - `NEXT_PUBLIC_SUPABASE_URL`: your hosted Supabase project URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: that project's anon (publishable) key
- The local URL `http://127.0.0.1:54321` only works on your own computer, not on a host
- Without them the build still passes, but the home page shows "call for prices" and enquiries, memorials and admin show a "missing env" error

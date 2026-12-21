-- Divya Seva: initial schema
create extension if not exists pgcrypto;

-- Admins ---------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Packages -------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  tier text not null unique check (tier in ('basic', 'standard', 'complete')),
  name_hi text not null,
  name_en text not null,
  inclusions_hi text[] not null default '{}',
  inclusions_en text[] not null default '{}',
  price integer not null check (price >= 0), -- rupees
  sort integer not null default 0,
  active boolean not null default true
);

-- Leads (website enquiries) --------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (phone ~ '^[0-9+ ]{10,15}$'),
  city text check (char_length(city) <= 80),
  service text not null default 'antim_yatra'
    check (service in ('antim_yatra', 'terahvi', 'shraddh', 'puja', 'other')),
  package_id uuid references public.packages (id),
  message text check (char_length(message) <= 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'converted', 'closed')),
  created_at timestamptz not null default now()
);

-- Families & deceased --------------------------------------------------
create table public.families (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  phone text not null,
  city text,
  address text,
  consent_memorial boolean not null default false,
  consent_reminders boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table public.deceased (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null,
  relation text, -- relation to the contact, e.g. father
  photo_path text,
  birth_date date,
  death_date date not null,
  death_tithi smallint check (death_tithi between 1 and 30),
  death_amanta_month smallint check (death_amanta_month between 0 and 11),
  tithi_overridden boolean not null default false,
  created_at timestamptz not null default now()
);

-- Vendors --------------------------------------------------------------
create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('pandit', 'transport', 'flowers', 'photo', 'other')),
  name text not null,
  phone text not null,
  area text,
  rate integer,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- Bookings -------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  deceased_id uuid references public.deceased (id) on delete set null,
  lead_id uuid references public.leads (id) on delete set null,
  type text not null check (type in ('antim_yatra', 'terahvi', 'shraddh', 'barsi', 'puja')),
  package_id uuid references public.packages (id),
  scheduled_at timestamptz,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'in_progress', 'completed', 'cancelled')),
  amount integer not null default 0,
  advance_paid integer not null default 0,
  payment_link text,
  pandit_id uuid references public.vendors (id),
  backup_pandit_id uuid references public.vendors (id),
  transport_id uuid references public.vendors (id),
  notes text,
  created_at timestamptz not null default now()
);

-- Memorials ------------------------------------------------------------
create table public.memorials (
  id uuid primary key default gen_random_uuid(),
  deceased_id uuid not null unique references public.deceased (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  life_story text,
  published boolean not null default false,
  expires_at date not null default (current_date + interval '1 year'),
  created_at timestamptz not null default now()
);

create table public.condolences (
  id uuid primary key default gen_random_uuid(),
  memorial_id uuid not null references public.memorials (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  message text not null check (char_length(message) between 1 and 1000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- A memorial can only be published if the family consented.
create or replace function public.check_memorial_consent() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.published and not exists (
    select 1 from deceased d join families f on f.id = d.family_id
    where d.id = new.deceased_id and f.consent_memorial
  ) then
    raise exception 'Family consent is required before publishing a memorial';
  end if;
  return new;
end $$;

create trigger memorial_consent before insert or update on public.memorials
for each row execute function public.check_memorial_consent();

-- Reminders ------------------------------------------------------------
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  deceased_id uuid not null references public.deceased (id) on delete cascade,
  kind text not null check (kind in ('terahvi', 'masik', 'barsi', 'shraddh')),
  due_date date not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'booked', 'skipped')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (deceased_id, kind, due_date)
);
create index reminders_due on public.reminders (status, due_date);

-- Public view of published, unexpired memorials -------------------------
create view public.public_memorials with (security_invoker = false) as
  select m.id, m.slug, m.life_story, d.name, d.photo_path, d.birth_date, d.death_date
  from public.memorials m join public.deceased d on d.id = m.deceased_id
  where m.published and m.expires_at >= current_date;

-- Row-level security ---------------------------------------------------
alter table public.admins enable row level security;
alter table public.packages enable row level security;
alter table public.leads enable row level security;
alter table public.families enable row level security;
alter table public.deceased enable row level security;
alter table public.vendors enable row level security;
alter table public.bookings enable row level security;
alter table public.memorials enable row level security;
alter table public.condolences enable row level security;
alter table public.reminders enable row level security;

-- Admins manage everything.
do $$
declare t text;
begin
  foreach t in array array['admins','packages','leads','families','deceased','vendors',
                           'bookings','memorials','condolences','reminders'] loop
    execute format('create policy admin_all on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Public can read active packages.
create policy public_read on public.packages for select to anon, authenticated using (active);

-- Public can submit enquiries (not read them).
create policy public_insert on public.leads for insert to anon, authenticated
  with check (status = 'new');

-- Public can read approved condolences on published memorials, and submit new ones for approval.
create policy public_read on public.condolences for select to anon, authenticated
  using (approved and exists (select 1 from public.public_memorials pm where pm.id = memorial_id));
create policy public_insert on public.condolences for insert to anon, authenticated
  with check (not approved and exists (select 1 from public.public_memorials pm where pm.id = memorial_id));

revoke all on public.public_memorials from anon, authenticated;
grant select on public.public_memorials to anon, authenticated;

-- Storage: memorial photos are public to read, admin to write.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;
create policy photos_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'photos' and public.is_admin())
  with check (bucket_id = 'photos' and public.is_admin());

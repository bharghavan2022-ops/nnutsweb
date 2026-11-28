-- NNUTS Media — lead operations schema
-- Contacts are de-duplicated by email. Every submission is kept as an enquiry;
-- repeat submissions on the same route within 30 days are flagged, not dropped.
-- RLS is enabled with NO policies: only the service role (server) can read/write.

create extension if not exists citext;
create extension if not exists pgcrypto;

do $$ begin
  create type enquiry_route as enum ('growth', 'creative', 'audit');
exception when duplicate_object then null; end $$;

do $$ begin
  create type follow_up_status as enum ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'spam');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Contacts
-- ---------------------------------------------------------------------------
create table if not exists contacts (
  id          uuid primary key default gen_random_uuid(),
  email       citext not null unique,
  name        text not null,
  phone       text,
  brand       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9X Audit runs (one row per assessment attempt)
-- ---------------------------------------------------------------------------
create table if not exists audit_runs (
  id             uuid primary key default gen_random_uuid(),
  handle         text not null,
  mode           text not null check (mode in ('automated', 'manual')),
  status         text not null check (status in ('assessed', 'limited', 'not_found', 'ineligible', 'manual_review', 'error')),
  assessed_count int  not null default 0,
  overall_score  int  check (overall_score between 0 and 100),
  result         jsonb not null default '{}'::jsonb,
  ip_hash        text,
  created_at     timestamptz not null default now()
);
create index if not exists audit_runs_handle_idx on audit_runs (handle, created_at desc);
create index if not exists audit_runs_created_idx on audit_runs (created_at);

-- ---------------------------------------------------------------------------
-- Enquiries
-- ---------------------------------------------------------------------------
create table if not exists enquiries (
  id                  uuid primary key default gen_random_uuid(),
  contact_id          uuid not null references contacts (id) on delete cascade,
  route               enquiry_route not null,
  service_type        text,
  requirement         text,
  budget_range        text,
  timeline            text,
  brief               text,
  preferred_contact   text,
  instagram_handle    text,
  audit_run_id        uuid references audit_runs (id) on delete set null,
  consent_at          timestamptz not null,

  -- attribution
  source              text,
  utm_source          text,
  utm_medium          text,
  utm_campaign        text,
  utm_term            text,
  utm_content         text,
  page_path           text,
  landing_page        text,
  referrer            text,

  -- operations
  status              follow_up_status not null default 'new',
  owner               text,
  is_duplicate        boolean not null default false,
  duplicate_of        uuid references enquiries (id) on delete set null,
  notification_status text not null default 'pending'
                      check (notification_status in ('pending', 'sent', 'failed', 'disabled')),
  notes               text,

  ip_hash             text,
  user_agent          text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists enquiries_contact_route_idx on enquiries (contact_id, route, created_at desc);
create index if not exists enquiries_status_idx on enquiries (status, created_at desc);
create index if not exists enquiries_campaign_idx on enquiries (utm_campaign);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists contacts_touch on contacts;
create trigger contacts_touch before update on contacts for each row execute function touch_updated_at();
drop trigger if exists enquiries_touch on enquiries;
create trigger enquiries_touch before update on enquiries for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------------
-- submit_enquiry: atomic contact upsert + duplicate detection + insert
-- ---------------------------------------------------------------------------
create or replace function submit_enquiry(p jsonb) returns jsonb
language plpgsql as $$
declare
  v_contact_id uuid;
  v_prior      uuid;
  v_id         uuid;
  v_route      enquiry_route := (p->>'route')::enquiry_route;
begin
  insert into contacts (email, name, phone, brand)
  values (p->>'email', p->>'name', nullif(p->>'phone', ''), nullif(p->>'brand', ''))
  on conflict (email) do update
    set name  = excluded.name,
        phone = coalesce(excluded.phone, contacts.phone),
        brand = coalesce(excluded.brand, contacts.brand)
  returning id into v_contact_id;

  -- Serialise concurrent submissions for the same contact
  perform pg_advisory_xact_lock(hashtext(v_contact_id::text));

  select id into v_prior
  from enquiries
  where contact_id = v_contact_id
    and route = v_route
    and is_duplicate = false
    and created_at > now() - interval '30 days'
  order by created_at desc
  limit 1;

  insert into enquiries (
    contact_id, route, service_type, requirement, budget_range, timeline, brief,
    preferred_contact, instagram_handle, audit_run_id, consent_at,
    source, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
    page_path, landing_page, referrer,
    owner, is_duplicate, duplicate_of, notification_status, ip_hash, user_agent
  ) values (
    v_contact_id, v_route, p->>'service_type', p->>'requirement', p->>'budget_range', p->>'timeline', p->>'brief',
    p->>'preferred_contact', p->>'instagram_handle', nullif(p->>'audit_run_id', '')::uuid, (p->>'consent_at')::timestamptz,
    p->>'source', p->>'utm_source', p->>'utm_medium', p->>'utm_campaign', p->>'utm_term', p->>'utm_content',
    p->>'page_path', p->>'landing_page', p->>'referrer',
    p->>'owner', v_prior is not null, v_prior, coalesce(p->>'notification_status', 'pending'),
    p->>'ip_hash', p->>'user_agent'
  ) returning id into v_id;

  return jsonb_build_object(
    'enquiry_id', v_id,
    'contact_id', v_contact_id,
    'is_duplicate', v_prior is not null,
    'duplicate_of', v_prior
  );
end $$;

-- ---------------------------------------------------------------------------
-- Retention: purge stale audit runs and spam-marked enquiries
-- Schedule with pg_cron, e.g.  select cron.schedule('purge', '0 3 * * *', $$select purge_expired(90, 30)$$);
-- ---------------------------------------------------------------------------
create or replace function purge_expired(audit_days int default 90, spam_days int default 30) returns jsonb
language plpgsql as $$
declare a int; s int;
begin
  delete from audit_runs r
   where r.created_at < now() - make_interval(days => audit_days)
     and not exists (select 1 from enquiries e where e.audit_run_id = r.id);
  get diagnostics a = row_count;
  delete from enquiries where status = 'spam' and created_at < now() - make_interval(days => spam_days);
  get diagnostics s = row_count;
  return jsonb_build_object('audit_runs_deleted', a, 'spam_enquiries_deleted', s);
end $$;

-- ---------------------------------------------------------------------------
-- Team-facing pipeline view
-- ---------------------------------------------------------------------------
create or replace view lead_pipeline with (security_invoker = on) as
select e.id, e.created_at, e.route, e.status, e.owner, e.is_duplicate,
       c.name, c.email, c.phone, c.brand,
       e.service_type, e.requirement, e.budget_range, e.timeline, e.instagram_handle,
       e.source, e.utm_source, e.utm_medium, e.utm_campaign, e.page_path,
       e.notification_status
from enquiries e join contacts c on c.id = e.contact_id;

-- ---------------------------------------------------------------------------
-- Lock everything down: server (service role / sb_secret key) only.
-- RLS on + no policies blocks anon/authenticated even if grants exist; grants are
-- revoked anyway as a second layer. Supabase requires explicit grants for
-- service_role too ("a missing grant returns a permission error"), so grant them.
-- ---------------------------------------------------------------------------
alter table contacts   enable row level security;
alter table enquiries  enable row level security;
alter table audit_runs enable row level security;

revoke all on contacts, enquiries, audit_runs, lead_pipeline from anon, authenticated;
revoke all on function submit_enquiry(jsonb)   from public, anon, authenticated;
revoke all on function purge_expired(int, int) from public, anon, authenticated;
revoke all on function touch_updated_at()      from public, anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on contacts, enquiries, audit_runs to service_role;
grant select on lead_pipeline to service_role;
grant execute on function submit_enquiry(jsonb)   to service_role;
grant execute on function purge_expired(int, int) to service_role;

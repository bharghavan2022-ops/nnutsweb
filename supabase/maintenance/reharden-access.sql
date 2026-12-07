-- Re-apply the access lockdown from migrations/20261127000000_leads.sql.
-- Safe to run any number of times (Supabase dashboard -> SQL Editor).
--
-- Use it after restoring a paused project, restoring from backup, or any time
-- `node scripts/verify-supabase.mjs` / the E2E test reports that the public
-- (publishable) key can read or write lead data.
--
-- Result: only the server (secret / service_role key) can touch lead data.
-- The public key and signed-in users can do nothing with these tables.

alter table public.contacts   enable row level security;
alter table public.enquiries  enable row level security;
alter table public.audit_runs enable row level security;

-- No policies exist on purpose: RLS on + no policy = deny for anon/authenticated.
-- Remove any policy that might have been added by hand.
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in ('contacts', 'enquiries', 'audit_runs')
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

revoke all on public.contacts, public.enquiries, public.audit_runs, public.lead_pipeline from anon, authenticated;
revoke all on function public.submit_enquiry(jsonb)   from public, anon, authenticated;
revoke all on function public.purge_expired(int, int) from public, anon, authenticated;
revoke all on function public.touch_updated_at()      from public, anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on public.contacts, public.enquiries, public.audit_runs to service_role;
grant select on public.lead_pipeline to service_role;
grant execute on function public.submit_enquiry(jsonb)   to service_role;
grant execute on function public.purge_expired(int, int) to service_role;

-- Check: every row below should show rls = true and no anon/authenticated privileges.
select c.relname as object,
       c.relrowsecurity as rls,
       has_table_privilege('anon', c.oid, 'select, insert, update, delete')          as anon_can,
       has_table_privilege('authenticated', c.oid, 'select, insert, update, delete') as authenticated_can
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('contacts', 'enquiries', 'audit_runs', 'lead_pipeline')
order by 1;

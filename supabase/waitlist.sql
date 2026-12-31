-- CollectCare waitlist. Safe to run more than once. Adds one table and one function; changes nothing else.
-- Visitors can only add themselves through join_waitlist(). They can never read the list.
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  first_name text check (length(first_name) <= 60),
  who_for text check (who_for in ('self','kids','parent','kids_and_parent','other')),
  source text check (length(source) <= 100),
  agreed_at timestamptz not null default now(),
  consent_text text not null default 'I''m 18 or older. Email me when CollectCare opens, plus occasional updates. I can unsubscribe any time.',
  unsubscribed_at timestamptz
);
create unique index if not exists waitlist_email on public.waitlist (lower(email));
create index if not exists waitlist_agreed on public.waitlist (agreed_at);
alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;
grant select on public.waitlist to authenticated;
drop policy if exists waitlist_admin_read on public.waitlist;
create policy waitlist_admin_read on public.waitlist for select to authenticated using (public.is_admin());

create or replace function public.join_waitlist(p_email text, p_first_name text default null, p_who text default null, p_source text default null, p_agreed boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_agreed is not true then raise exception 'consent required'; end if;
  -- Simple flood limit: stops a script from filling the table.
  if (select count(*) from public.waitlist where agreed_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy, try again shortly';
  end if;
  -- A repeat sign-up looks the same as a new one, so nobody can test whether an email is on the list.
  insert into public.waitlist (email, first_name, who_for, source)
  values (lower(trim(p_email)), nullif(trim(p_first_name), ''), nullif(p_who, ''), nullif(p_source, ''))
  on conflict (lower(email)) do nothing;
end $$;
revoke all on function public.join_waitlist(text, text, text, text, boolean) from public;
grant execute on function public.join_waitlist(text, text, text, text, boolean) to anon, authenticated;

-- Refresh the app's connection, then show a success message.
notify pgrst, 'reload schema';
select 'Waitlist is ready' as result;

-- Optional answers after joining. Adds one column and two functions; join_waitlist() is unchanged.
-- The page makes a random one-time key at sign-up. Only that key can add answers, once, within an hour.
alter table public.waitlist add column if not exists answer_key uuid;
create unique index if not exists waitlist_answer_key on public.waitlist (answer_key) where answer_key is not null;

create or replace function public.join_waitlist_with_key(p_email text, p_key uuid, p_source text default null, p_agreed boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_agreed is not true then raise exception 'consent required'; end if;
  if (select count(*) from public.waitlist where agreed_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy, try again shortly';
  end if;
  -- A repeat sign-up looks the same as a new one, and its key is ignored, so nobody can test or change someone else's entry.
  insert into public.waitlist (email, source, answer_key)
  values (lower(trim(p_email)), nullif(p_source, ''), p_key)
  on conflict (lower(email)) do nothing;
end $$;
revoke all on function public.join_waitlist_with_key(text, uuid, text, boolean) from public;
grant execute on function public.join_waitlist_with_key(text, uuid, text, boolean) to anon, authenticated;

create or replace function public.add_waitlist_answers(p_key uuid, p_first_name text default null, p_who text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.waitlist
  set first_name = coalesce(nullif(trim(p_first_name), ''), first_name),
      who_for = coalesce(nullif(p_who, ''), who_for),
      answer_key = null
  where answer_key = p_key and agreed_at > now() - interval '1 hour';
end $$;
revoke all on function public.add_waitlist_answers(uuid, text, text) from public;
grant execute on function public.add_waitlist_answers(uuid, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

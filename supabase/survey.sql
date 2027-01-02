-- Two-question survey, no name or email. The page can only write through save_survey(); nobody outside can read.
create table if not exists public.survey_answers(
 id uuid primary key, answered_at timestamptz not null default now(),
 help_most text not null check (help_most in ('appointments','prescriptions','insurance','medicare','jerry','none')),
 would_use text not null check (would_use in ('would_pay','if_free','not_sure','no')),
 source text check (length(source)<=100));
alter table public.survey_answers enable row level security;
revoke all on public.survey_answers from anon, authenticated;
create or replace function public.save_survey(p_key uuid,p_help text,p_use text,p_source text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
 if (select count(*) from public.survey_answers where answered_at > now() - interval '1 minute') >= 60 then raise exception 'busy, try again shortly'; end if;
 insert into public.survey_answers(id,help_most,would_use,source) values(p_key,p_help,p_use,nullif(p_source,'')) on conflict(id) do nothing;
end $$;
revoke all on function public.save_survey(uuid,text,text,text) from public;
grant execute on function public.save_survey(uuid,text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';

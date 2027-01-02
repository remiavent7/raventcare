-- One question, pick as many as you like. Still no name or email; only these functions can write.
alter table public.survey_answers add column if not exists picks text[] not null
 check (cardinality(picks) between 1 and 11 and picks <@ array['appointments','prescriptions','records','insurance','medicare','benefits','elder_care','family_care','find_doctor','visit_notes','jerry','none']
  and (not 'none' = any(picks) or cardinality(picks)=1));
alter table public.survey_answers alter column help_most drop not null, alter column would_use drop not null;
create or replace function public.save_survey_picks(p_key uuid,p_picks text[],p_source text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
 if (select count(*) from public.survey_answers where answered_at > now() - interval '1 minute') >= 60 then raise exception 'busy, try again shortly'; end if;
 insert into public.survey_answers(id,picks,source) values(p_key,array(select distinct unnest(p_picks)),nullif(p_source,'')) on conflict(id) do nothing;
end $$;
revoke all on function public.save_survey_picks(uuid,text[],text) from public;
grant execute on function public.save_survey_picks(uuid,text[],text) to anon, authenticated;
-- The first version of the page (two questions) may still be open on someone's phone.
create or replace function public.save_survey(p_key uuid,p_help text,p_use text,p_source text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
 if (select count(*) from public.survey_answers where answered_at > now() - interval '1 minute') >= 60 then raise exception 'busy, try again shortly'; end if;
 insert into public.survey_answers(id,picks,help_most,would_use,source) values(p_key,array[p_help],p_help,p_use,nullif(p_source,'')) on conflict(id) do nothing;
end $$;
notify pgrst, 'reload schema';

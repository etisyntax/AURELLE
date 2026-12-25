-- AURÉLLE / AUR-WEB-001
-- 16. Contact and event enquiries
-- Messages from the Contact and Experiences pages now name a topic and a
-- kitchen, and go in through one checked function with a simple limit per email,
-- instead of a direct insert anyone with the public key could flood.

alter table public.enquiries
  add column if not exists topic text not null default 'general',
  add column if not exists branch_id uuid references public.branches (id) on delete set null,
  add column if not exists handled_by uuid references public.profiles (id) on delete set null;

alter table public.enquiries
  add constraint enquiries_topic_ok check (topic in ('general', 'private-dining', 'corporate', 'celebration', 'feedback', 'press', 'careers'));

-- Close the old direct route.
drop policy if exists enquiries_insert on public.enquiries;
revoke insert on public.enquiries from anon, authenticated;

create or replace function public.submit_enquiry(
  p_topic      text,
  p_branch     text,
  p_experience text,
  p_name       text,
  p_email      text,
  p_phone      text,
  p_message    text,
  p_date       date,
  p_guests     int
)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email  text := lower(trim(coalesce(p_email, '')));
  v_branch uuid;
  v_exp    uuid;
  v_id     uuid;
  v_subject text;
begin
  if p_topic not in ('general', 'private-dining', 'corporate', 'celebration', 'feedback', 'press', 'careers') then raise exception 'invalid_topic'; end if;
  if char_length(trim(coalesce(p_name, ''))) not between 2 and 120 then raise exception 'invalid_name'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then raise exception 'invalid_email'; end if;
  if p_phone is not null and p_phone <> '' and p_phone !~ '^\+?[0-9 ]{10,16}$' then raise exception 'invalid_phone'; end if;
  if char_length(trim(coalesce(p_message, ''))) not between 5 and 4000 then raise exception 'message_length'; end if;
  if p_guests is not null and p_guests not between 1 and 500 then raise exception 'invalid_guests'; end if;
  if p_date is not null and (p_date < public.restaurant_now()::date or p_date > public.restaurant_now()::date + 400) then raise exception 'invalid_date'; end if;

  -- At most 5 messages per email address in 24 hours.
  if (select count(*) from public.enquiries where email = v_email and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'too_many_messages';
  end if;

  if p_branch is not null and p_branch <> '' then
    select id into v_branch from public.branches where slug = p_branch and is_active;
    if v_branch is null then raise exception 'branch_not_found'; end if;
  end if;
  if p_experience is not null and p_experience <> '' then
    select id into v_exp from public.experiences where slug = p_experience;
  end if;

  v_subject := case p_topic
    when 'private-dining' then 'Private dining'
    when 'corporate' then 'Corporate dining'
    when 'celebration' then 'Celebration'
    when 'feedback' then 'Feedback'
    when 'press' then 'Press'
    when 'careers' then 'Careers'
    else 'General enquiry' end;

  insert into public.enquiries (topic, branch_id, experience_id, name, email, phone, subject, message, preferred_date, guests)
  values (p_topic, v_branch, v_exp, trim(p_name), v_email, nullif(trim(coalesce(p_phone, '')), ''), v_subject, trim(p_message), p_date, p_guests)
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.submit_enquiry(text, text, text, text, text, text, text, date, int) from public;
grant execute on function public.submit_enquiry(text, text, text, text, text, text, text, date, int) to anon, authenticated;

-- Admins mark messages as handled (and by whom).
grant update (is_read, handled_by) on public.enquiries to authenticated;

-- منصة A9: قائمة محاضرات النسائية والتوليد (انطبق على القاعدة مباشرة)
-- الجدول private.lecture_checks: لكل طالب ولكل محاضرة، خلصها (done) وما ضبطها (weak).
-- المفاتيح: o1..o35 و g1..g21 و v1..v2 (نفس ترتيب assets/lectures.js).
-- الدوال: a9_lec_checks (صحاتي) و a9_lec_set (أغير صحة وحدة)، للمسجلين دخول بس، وكل طالب يشوف صحاته هو بس.
create table if not exists private.lecture_checks (
  student_id  int not null references private.students(id) on delete cascade,
  item        text not null check (item ~ '^(o([1-9]|[12][0-9]|3[0-5])|g([1-9]|1[0-9]|2[01])|v[12])$'),
  done        boolean not null default false,
  weak        boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (student_id, item)
);
alter table private.lecture_checks enable row level security;

create or replace function public.a9_lec_checks(p_token uuid)
returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_id int := private.session_student(p_token);
begin
  if v_id is null then raise exception 'no_session'; end if;
  return coalesce((select json_object_agg(c.item, json_build_object('d', c.done, 'w', c.weak))
                     from private.lecture_checks c where c.student_id = v_id and (c.done or c.weak)), '{}'::json);
end $$;

create or replace function public.a9_lec_set(p_token uuid, p_item text, p_done boolean, p_weak boolean)
returns json
language plpgsql volatile security definer set search_path = '' as $$
declare v_id int := private.session_student(p_token);
begin
  if v_id is null then raise exception 'no_session'; end if;
  if p_item is null or p_item !~ '^(o([1-9]|[12][0-9]|3[0-5])|g([1-9]|1[0-9]|2[01])|v[12])$' then
    return json_build_object('ok', false, 'error', 'bad_item');
  end if;
  insert into private.lecture_checks (student_id, item, done, weak, updated_at)
  values (v_id, p_item, coalesce(p_done, false), coalesce(p_weak, false), now())
  on conflict (student_id, item) do update set done = excluded.done, weak = excluded.weak, updated_at = now();
  return json_build_object('ok', true);
end $$;

revoke all on function public.a9_lec_checks(uuid), public.a9_lec_set(uuid, text, boolean, boolean) from public;
grant execute on function public.a9_lec_checks(uuid), public.a9_lec_set(uuid, text, boolean, boolean) to anon, authenticated;

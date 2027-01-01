-- Access rules, and the steps that must happen all-or-nothing (phases 3 to 5, 7).
--
-- The model in four lines:
--   1. Visitors (anon) can touch nothing. The public site reads and writes through the server.
--   2. Base tables: only an active teacher, through row level security.
--   3. Students never touch a base table. They read the my_* views below, which return only
--      their own rows and leave out private columns (teacher notes, unrevealed answers).
--   4. Students change homework only through the four homework functions, which check every step.

-- ─────────────────────────────────────────────────────────────
-- 1. Start from nothing
-- ─────────────────────────────────────────────────────────────

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
-- Postgres lets everyone run new functions unless this is switched off without naming a schema.
alter default privileges revoke execute on functions from public;
grant all on all tables in schema public to service_role;

-- ─────────────────────────────────────────────────────────────
-- 2. Small schema additions
-- ─────────────────────────────────────────────────────────────

-- The school runs on Tehran time; each person can change their own in Settings.
alter table profiles alter column timezone set default 'Asia/Tehran';
update profiles set timezone = 'Asia/Tehran' where timezone = 'UTC';

-- Every change of a student's level, for the progress chart (S25).
create table level_history (
  id         bigint generated always as identity primary key,
  student_id uuid        not null references profiles (id) on delete cascade,
  level      cefr_level  not null,
  created_at timestamptz not null default now()
);
create index on level_history (student_id, created_at);
alter table level_history enable row level security;

create function log_level() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into level_history (student_id, level) values (new.id, new.level);
  return null;
end;
$$;
create trigger profiles_level_insert after insert on profiles
  for each row when (new.level is not null) execute function log_level();
create trigger profiles_level_update after update of level on profiles
  for each row when (new.level is not null and new.level is distinct from old.level) execute function log_level();

-- Private files: homework attachments and uploads. No storage policies on purpose: the
-- server checks who is asking, then hands out a short-lived link for that one file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('homework', 'homework', false, 10485760, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg', 'image/png', 'audio/mpeg'
]);

-- ─────────────────────────────────────────────────────────────
-- 3. Who is asking
-- ─────────────────────────────────────────────────────────────

-- As before, but a deactivated teacher account no longer counts.
create or replace function is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'teacher' and is_active);
$$;

-- The logged-in student's id, or null for anyone else (teacher, visitor, deactivated account).
create function current_student() returns uuid
language sql stable security definer set search_path = public as $$
  select id from profiles where id = auth.uid() and role = 'student' and is_active;
$$;

grant execute on function is_teacher(), current_student() to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────
-- 4. Teacher: everything, on every table
-- ─────────────────────────────────────────────────────────────

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'leads', 'packages', 'student_packages', 'classes', 'class_members', 'lessons',
    'attendance', 'assignments', 'assignment_files', 'assignment_questions', 'submissions',
    'submission_answers', 'submission_files', 'test_questions', 'test_attempts', 'test_answers',
    'email_log', 'level_history'
  ] loop
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('create policy teacher_all on %I for all to authenticated using ((select is_teacher())) with check ((select is_teacher()))', t);
  end loop;
end;
$$;

-- How often each test question is answered correctly (S6). Runs with the reader's own rights.
create view question_stats with (security_invoker = true) as
  select question_id, count(*)::int as answers, count(*) filter (where is_correct)::int as correct
  from test_answers group by question_id;
grant select on question_stats to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 5. Students: read-only views of their own rows
-- ─────────────────────────────────────────────────────────────

create view my_classes with (security_barrier = true) as
  select c.id, c.name, c.format, c.level, c.description, c.meeting_url
  from classes c
  join class_members m on m.class_id = c.id
  where m.student_id = current_student() and m.left_at is null and not c.is_archived;

-- Lessons of their current classes since they joined, plus any lesson they were marked for.
-- Leaves out lessons.teacher_notes.
create view my_lessons with (security_barrier = true) as
  select l.id, l.class_id, c.name as class_name, l.starts_at, l.duration_min, l.status, l.topic,
         a.status as attendance, a.student_package_id
  from lessons l
  join classes c on c.id = l.class_id
  left join attendance a on a.lesson_id = l.id and a.student_id = current_student()
  where a.student_id is not null
     or exists (
       select 1 from class_members m
       where m.class_id = l.class_id and m.student_id = current_student()
         and m.left_at is null and l.starts_at >= m.joined_at
     );

-- Published homework. After leaving a class, only finished work stays visible.
create view my_homework with (security_barrier = true) as
  select s.id, s.assignment_id, a.class_id, c.name as class_name, a.title, a.instructions, a.due_at,
         a.max_score, a.allow_late, a.allow_files, s.status, s.attempt, s.text_answer,
         s.submitted_at, s.is_late, s.score, s.feedback, s.graded_at
  from submissions s
  join assignments a on a.id = s.assignment_id
  join classes c on c.id = a.class_id
  where s.student_id = current_student()
    and a.published_at is not null
    and (s.status in ('submitted', 'graded') or exists (
      select 1 from class_members m
      where m.class_id = a.class_id and m.student_id = s.student_id and m.left_at is null));

-- Quiz questions with their own answers. The right answers and marks appear only once graded (S16).
create view my_homework_questions with (security_barrier = true) as
  select h.id as submission_id, q.id, q.position, q.type, q.prompt, q.options, q.points, sa.answer,
         case when h.status = 'graded' then q.correct_answer end as correct_answer,
         case when h.status = 'graded' then sa.is_correct end as is_correct,
         case when h.status = 'graded' then sa.points_awarded end as points_awarded
  from my_homework h
  join assignment_questions q on q.assignment_id = h.assignment_id
  left join submission_answers sa on sa.submission_id = h.id and sa.question_id = q.id;

create view my_homework_files with (security_barrier = true) as
  select f.id, h.id as submission_id, f.file_name, f.storage_path
  from my_homework h join assignment_files f on f.assignment_id = h.assignment_id;

create view my_submission_files with (security_barrier = true) as
  select f.id, f.submission_id, f.attempt, f.file_name, f.storage_path, f.created_at
  from my_homework h join submission_files f on f.submission_id = h.id;

-- Leaves out student_packages.note.
create view my_packages with (security_barrier = true) as
  select sp.id, p.title, sp.lessons_total, sp.lessons_used, sp.starts_at, sp.expires_at, sp.created_at,
         case when sp.status = 'active' and sp.expires_at < now() then 'expired'::package_status else sp.status end as status
  from student_packages sp join packages p on p.id = sp.package_id
  where sp.student_id = current_student();

create view my_levels with (security_barrier = true) as
  select level, created_at from level_history where student_id = current_student();

grant select on my_classes, my_lessons, my_homework, my_homework_questions, my_homework_files,
  my_submission_files, my_packages, my_levels to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 6. Students: the only ways to change anything
--    Errors are short codes the site turns into a sentence.
-- ─────────────────────────────────────────────────────────────

-- Locks the submission and checks that this student may still work on it. Internal.
create function open_submission(p_submission uuid) returns submissions
language plpgsql security definer set search_path = public as $$
declare
  s submissions;
  a assignments;
begin
  select * into s from submissions where id = p_submission and student_id = current_student() for update;
  if not found then raise exception 'not_found'; end if;
  select * into a from assignments where id = s.assignment_id and published_at is not null;
  if not found or not exists (
    select 1 from class_members m where m.class_id = a.class_id and m.student_id = s.student_id and m.left_at is null
  ) then raise exception 'not_found'; end if;
  if s.status not in ('assigned', 'in_progress', 'resubmit_requested') then raise exception 'locked'; end if;
  -- After the deadline only if late work is allowed, or the teacher asked for it again.
  if a.due_at < now() and not a.allow_late and s.status <> 'resubmit_requested' then raise exception 'closed'; end if;
  return s;
end;
$$;

-- Autosave (S12). p_answers: {"<question id>": <option index or text>}.
create function save_homework(p_submission uuid, p_text text, p_answers jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s submissions := open_submission(p_submission);
begin
  if length(p_text) > 20000 or length(p_answers::text) > 100000 then raise exception 'too_long'; end if;

  update submissions
  set text_answer = nullif(p_text, ''),
      status = case when status = 'assigned' then 'in_progress' else status end,
      updated_at = now()
  where id = s.id;

  insert into submission_answers (submission_id, question_id, answer)
  select s.id, q.id, e.value
  from jsonb_each(coalesce(p_answers, '{}')) e
  join assignment_questions q on q.id::text = e.key and q.assignment_id = s.assignment_id
  where jsonb_typeof(e.value) in ('number', 'string')
  on conflict (submission_id, question_id) do update set answer = excluded.answer;
end;
$$;

-- Registers a file that was just uploaded. Files added while resubmitting belong to the next attempt.
create function add_submission_file(p_submission uuid, p_path text, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  s submissions := open_submission(p_submission);
  next_attempt int := s.attempt + (s.status = 'resubmit_requested')::int;
  file_id uuid;
begin
  if not (select allow_files from assignments where id = s.assignment_id) then raise exception 'no_files'; end if;
  if (select count(*) from submission_files where submission_id = s.id and attempt = next_attempt) >= 5 then
    raise exception 'too_many_files';
  end if;
  if p_path not like 'submissions/' || s.student_id || '/' || s.id || '/%' then raise exception 'not_found'; end if;

  insert into submission_files (submission_id, attempt, storage_path, file_name)
  values (s.id, next_attempt, p_path, left(p_name, 200)) returning id into file_id;
  update submissions set status = case when status = 'assigned' then 'in_progress' else status end, updated_at = now()
  where id = s.id;
  return file_id;
end;
$$;

-- Removes a file of the attempt in progress and returns its path, so the server can delete it.
-- Files of earlier attempts stay.
create function remove_submission_file(p_file uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  s submissions;
  path text;
begin
  s := open_submission((select submission_id from submission_files where id = p_file));
  delete from submission_files
  where id = p_file and attempt = s.attempt + (s.status = 'resubmit_requested')::int
  returning storage_path into path;
  if path is null then raise exception 'not_found'; end if;
  return path;
end;
$$;

-- Small differences that don't make a short answer wrong: case, spacing, curly quotes, a final full stop.
create function normal_answer(p text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(regexp_replace(lower(trim(translate(p, '’‘“”', '''''""'))), '\s+', ' ', 'g'), '\s*[.!?]$', '');
$$;

-- Hands the work in and marks the quiz (S12, S13, S15).
create function submit_homework(p_submission uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  s submissions := open_submission(p_submission);
  resubmit boolean := s.status = 'resubmit_requested';
  next_attempt int := s.attempt + resubmit::int;
begin
  if coalesce(trim(s.text_answer), '') = ''
     and not exists (select 1 from submission_answers where submission_id = s.id and answer <> '""')
     and not exists (select 1 from submission_files where submission_id = s.id and attempt = next_attempt)
  then raise exception 'empty'; end if;

  -- correct_answer: mcq = option index; short_text = list of accepted answers; long_text = null.
  update submission_answers sa
  set is_correct = r.ok, points_awarded = case when r.ok then r.points when not r.ok then 0 end
  from (
    select q.id, q.points, case q.type
      when 'mcq' then x.answer = q.correct_answer
      when 'short_text' then exists (
        select 1 from jsonb_array_elements_text(q.correct_answer) ok
        where normal_answer(ok) = normal_answer(x.answer #>> '{}'))
    end as ok
    from submission_answers x join assignment_questions q on q.id = x.question_id
    where x.submission_id = s.id
  ) r
  where sa.submission_id = s.id and sa.question_id = r.id;

  update submissions
  set status = 'submitted', submitted_at = now(), updated_at = now(), attempt = next_attempt,
      -- Late is decided by the first hand-in; work the teacher asked for again isn't late.
      is_late = case when resubmit then is_late
                     else coalesce((select due_at < now() from assignments where id = s.assignment_id), false) end,
      auto_score = (select sum(points_awarded) from submission_answers where submission_id = s.id)
  where id = s.id;
end;
$$;

grant execute on function save_homework(uuid, text, jsonb), add_submission_file(uuid, text, text),
  remove_submission_file(uuid), submit_homework(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 7. Homework rows appear by themselves (S11)
-- ─────────────────────────────────────────────────────────────

create function create_submissions_on_publish() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into submissions (assignment_id, student_id)
  select new.id, student_id from class_members where class_id = new.class_id and left_at is null
  on conflict do nothing;
  return null;
end;
$$;
create trigger assignments_published after insert or update of published_at on assignments
  for each row when (new.published_at is not null) execute function create_submissions_on_publish();

-- A student who joins later gets the homework that is already out.
create function create_submissions_on_join() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into submissions (assignment_id, student_id)
  select id, new.student_id from assignments where class_id = new.class_id and published_at is not null
  on conflict do nothing;
  return null;
end;
$$;
create trigger class_members_joined after insert or update of left_at on class_members
  for each row when (new.left_at is null) execute function create_submissions_on_join();

-- ─────────────────────────────────────────────────────────────
-- 8. Teacher steps that touch several tables. These run with the teacher's own rights, so the
--    policies in section 4 still decide; anyone else simply finds no rows.
-- ─────────────────────────────────────────────────────────────

-- Grade, correct a grade, or ask for the work again (S14). p_points: {"<question id>": points}.
create function grade_submission(p_submission uuid, p_score int, p_feedback text, p_points jsonb, p_resubmit boolean)
returns void language plpgsql security invoker set search_path = public as $$
declare s submissions;
begin
  select * into s from submissions where id = p_submission for update;
  if not found then raise exception 'not_found'; end if;
  if s.status not in ('submitted', 'graded') then raise exception 'locked'; end if;
  if not p_resubmit and (p_score is null or p_score < 0
     or p_score > (select max_score from assignments where id = s.assignment_id)) then raise exception 'score'; end if;

  update submission_answers sa
  set points_awarded = least(greatest((e.value)::int, 0), q.points), is_correct = (e.value)::int >= q.points
  from jsonb_each_text(coalesce(p_points, '{}')) e join assignment_questions q on q.id::text = e.key
  where sa.submission_id = s.id and sa.question_id = q.id;

  update submissions
  set status = case when p_resubmit then 'resubmit_requested' else 'graded' end::submission_status,
      score = case when p_resubmit then null else p_score end,
      feedback = nullif(trim(p_feedback), ''), graded_at = now(), updated_at = now(),
      auto_score = (select sum(points_awarded) from submission_answers where submission_id = s.id)
  where id = s.id;
end;
$$;

-- Attendance and credits together (S20). p_marks: {"<student id>": "present"|"absent"|"excused"}.
-- Present and absent use one lesson from the oldest active package; excused uses none.
-- Saving again corrects it: a credit is given back or taken only where the mark needs it.
-- Returns how many students were charged nothing because they have no active package.
create function mark_attendance(p_lesson uuid, p_marks jsonb, p_topic text, p_notes text)
returns int language plpgsql security invoker set search_path = public as $$
declare
  l lessons;
  mark record;
  charged uuid;
  unpaid int := 0;
begin
  select * into l from lessons where id = p_lesson for update;
  if not found then raise exception 'not_found'; end if;
  if l.status = 'cancelled' then raise exception 'cancelled'; end if;

  for mark in select key::uuid as student_id, value::attendance_status as status from jsonb_each_text(p_marks) loop
    select student_package_id into charged from attendance
    where lesson_id = l.id and student_id = mark.student_id;
    if not found then charged := null; end if;

    if mark.status = 'excused' and charged is not null then
      update student_packages
      set lessons_used = lessons_used - 1,
          status = case when status = 'exhausted'
                        then case when expires_at < now() then 'expired' else 'active' end::package_status
                        else status end
      where id = charged;
      charged := null;
    elsif mark.status <> 'excused' and charged is null then
      select id into charged from student_packages
      where student_id = mark.student_id and status = 'active' and lessons_used < lessons_total
        and starts_at::date <= l.starts_at::date and expires_at >= l.starts_at
      order by starts_at, created_at limit 1 for update;
      if charged is null then
        unpaid := unpaid + 1;
      else
        update student_packages
        set lessons_used = lessons_used + 1,
            status = case when lessons_used + 1 = lessons_total then 'exhausted' else 'active' end::package_status
        where id = charged;
      end if;
    end if;

    insert into attendance (lesson_id, student_id, status, student_package_id)
    values (l.id, mark.student_id, mark.status, charged)
    on conflict (lesson_id, student_id) do update
    set status = excluded.status, student_package_id = excluded.student_package_id, marked_at = now();
  end loop;

  update lessons set status = 'done', topic = nullif(trim(p_topic), ''), teacher_notes = nullif(trim(p_notes), '')
  where id = l.id;
  return unpaid;
end;
$$;

grant execute on function grade_submission(uuid, int, text, jsonb, boolean),
  mark_attendance(uuid, jsonb, text, text) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 9. Daily job (S22), called by the server only
-- ─────────────────────────────────────────────────────────────

create function expire_packages() returns int
language sql set search_path = public as $$
  with done as (
    update student_packages set status = 'expired' where status = 'active' and expires_at < now() returning 1
  ) select count(*)::int from done;
$$;
grant execute on function expire_packages() to service_role;

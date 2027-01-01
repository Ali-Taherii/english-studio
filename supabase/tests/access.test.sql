-- Who can see and do what. Run with `npx supabase test db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'teacher@t.test', '{"full_name":"T"}'),
  ('00000000-0000-0000-0000-00000000000b', 'sara@t.test', '{"full_name":"Sara"}'),
  ('00000000-0000-0000-0000-00000000000c', 'reza@t.test', '{"full_name":"Reza"}');
update profiles set role = 'teacher' where email = 'teacher@t.test';
update profiles set level = 'B1', notes = 'private' where email = 'sara@t.test';

insert into classes (id, name, format) values ('10000000-0000-0000-0000-000000000001', 'B1', 'group');
insert into class_members (class_id, student_id) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');
insert into assignments (id, class_id, title, instructions, published_at) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'HW', 'Do it', now());
insert into assignment_questions (id, assignment_id, position, type, prompt, options, correct_answer, points) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 1, 'mcq', 'q1', '["a","b"]', '1', 2),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 2, 'short_text', 'q2', null, '["don''t"]', 3);
insert into lessons (id, class_id, starts_at, teacher_notes) values
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', now() + interval '1 hour', 'secret');
insert into packages (id, slug, title, description, format, lesson_count, price_amount) values
  ('50000000-0000-0000-0000-000000000001', 'tap', '{"en":"P","fa":"P"}', '{"en":"","fa":""}', 'group', 1, 0);
insert into student_packages (student_id, package_id, lessons_total, expires_at) values
  ('00000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-000000000001', 1, now() + interval '30 days');

select is((select count(*)::int from submissions), 1, 'publishing creates a row for each member');
select is((select count(*)::int from level_history where student_id = '00000000-0000-0000-0000-00000000000b'), 1, 'level change is logged');

-- Visitor
set local role anon;
select throws_ok('select * from profiles', '42501', null, 'visitor cannot read profiles');
select throws_ok('select * from my_homework', '42501', null, 'visitor cannot read student views');
select throws_ok('insert into leads (source, full_name, email, locale) values (''contact_form'', ''x'', ''x'', ''fa'')', '42501', null, 'visitor cannot write leads');
reset role;

select is((select count(*)::int from pg_proc p where pronamespace = 'public'::regnamespace
  and has_function_privilege('anon', p.oid, 'execute')), 0, 'visitor can run no function');

-- Student: Sara
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from profiles), 0, 'student sees no profiles');
select is((select count(*)::int from submissions), 0, 'student sees no base submissions');
select is((select count(*)::int from assignment_questions), 0, 'student cannot read correct answers from the table');
select is((select count(*)::int from my_homework), 1, 'student sees own homework');
select is((select count(*)::int from my_homework_questions where correct_answer is not null), 0, 'answers hidden before grading');
select throws_ok($$insert into submissions (assignment_id, student_id) values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b')$$, '42501', null, 'student cannot insert');
select throws_ok('select expire_packages()', '42501', null, 'student cannot run the daily job');
select throws_ok(format('select open_submission(%L)', (select id from my_homework)), '42501', null, 'internal check is not callable');
update profiles set role = 'teacher' where id = '00000000-0000-0000-0000-00000000000b';
select is(is_teacher(), false, 'student cannot promote themselves');
select throws_ok(format('select submit_homework(%L)', (select id from my_homework)), 'P0001', 'empty', 'empty work cannot be handed in');
select lives_ok(format('select save_homework(%L, %L, %L)', (select id from my_homework), 'hi',
  '{"30000000-0000-0000-0000-000000000001":1,"30000000-0000-0000-0000-000000000002":" Don’t. "}'), 'student saves');
select lives_ok(format('select submit_homework(%L)', (select id from my_homework)), 'student submits');
select throws_ok(format('select save_homework(%L, %L, null)', (select id from my_homework), 'x'), 'P0001', 'locked', 'no edits after submitting');
select throws_ok(format('select grade_submission(%L, 100, null, null, false)', (select id from my_homework)), 'P0001', 'not_found', 'student cannot grade');
reset role;
select is((select auto_score from submissions), 5, 'quiz is marked, small typing differences ignored');
create temp table ids as select id from submissions; grant select on ids to authenticated;

-- Another student: Reza
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select is((select count(*)::int from my_homework) + (select count(*)::int from my_classes) + (select count(*)::int from my_packages) + (select count(*)::int from my_lessons), 0, 'another student sees nothing of it');
select throws_ok(format('select save_homework(%L, %L, null)', (select id from ids), 'x'), 'P0001', 'not_found', 'nor can they write to it');

-- Teacher
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*)::int from profiles), 3, 'teacher sees everyone');
select lives_ok(format('select grade_submission(%L, 90, %L, null, false)', (select id from ids), 'Good'), 'teacher grades');
select is(mark_attendance('40000000-0000-0000-0000-000000000001', '{"00000000-0000-0000-0000-00000000000b":"present"}', null, null), 0, 'attendance is paid from the package');
select is((select status::text || lessons_used from student_packages), 'exhausted1', 'last credit used');
select is(mark_attendance('40000000-0000-0000-0000-000000000001', '{"00000000-0000-0000-0000-00000000000b":"excused"}', null, null), 0, 'mark corrected');
select is((select status::text || lessons_used from student_packages), 'active0', 'credit given back');

-- Sara again, after grading, then deactivated
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from my_homework_questions where correct_answer is not null), 2, 'answers revealed after grading');
reset role;
update profiles set is_active = false where email = 'sara@t.test';
set local role authenticated;
select is((select count(*)::int from my_homework), 0, 'a deactivated student sees nothing');

select * from finish();
rollback;

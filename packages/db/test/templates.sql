-- The templates (B09, done-when 5, §15, D87): a template is one person's alone; one wording per person,
-- app and skeleton; the checks refuse a template that contradicts itself; the API's role may set a
-- template's status and account and nothing that makes it what it is; and an event's `parsed_by` names
-- one of its own person's templates. rls.sql walks the table with everyone else's rows.
\ir lib/helpers.sql
BEGIN;
SELECT no_plan();
SELECT tap_sen.fixture();

-- runs one query as a person through app_user, as the API does, and answers its first value, or the
-- error's code
CREATE FUNCTION pg_temp.as_app(uid uuid, q text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v text;
BEGIN
  PERFORM set_config('app.user_id', uid::text, true);
  SET LOCAL ROLE app_user;
  EXECUTE q INTO v;
  RESET ROLE;
  PERFORM set_config('app.user_id', '', true);
  RETURN v;
EXCEPTION WHEN others THEN
  RETURN 'error:' || SQLSTATE;
END
$$;

\set a '''00000000-0000-4000-8000-00000000000a'''
\set b '''00000000-0000-4000-8000-00000000000b'''

-- ── one person's templates are theirs (RLS) ─────────────────────────────────────────────────────

SELECT is(pg_temp.as_app(:a, $$SELECT count(*)::text FROM parse_templates$$), '1',
  'Aisyah sees her own template, and only that');
SELECT is(pg_temp.as_app(:a, $$SELECT count(*)::text FROM parse_templates WHERE user_id = '00000000-0000-4000-8000-00000000000b'$$), '0',
  'Aisyah sees none of Ben''s');
SELECT is(pg_temp.as_app(:a, $$WITH u AS (UPDATE parse_templates SET status = 'rejected'
  WHERE user_id = '00000000-0000-4000-8000-00000000000b' RETURNING 1) SELECT count(*)::text FROM u$$), '0',
  'Aisyah can''t reject Ben''s template');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000b', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', repeat('c', 64))
  RETURNING 1$$), 'error:42501', 'Aisyah can''t add a template for Ben');
SELECT is(pg_temp.as_app(NULL, $$SELECT count(*)::text FROM parse_templates$$), '0',
  'nobody signed in reads no templates');

-- ── one wording per person, app and skeleton (done-when 5, the unique key) ──────────────────────

SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', repeat('a', 64))
  RETURNING 1$$), 'error:23505', 'the same wording for the same app twice is refused');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.rytbank.app', 'out', 'Payment', 'You paid {amount}', repeat('a', 64))
  RETURNING 1$$), '1', 'the same wording for another app is a template of its own');

-- ── the checks refuse what contradicts itself ───────────────────────────────────────────────────

SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'ignore', 'OTP', 'Your code is {amount}', repeat('1', 64))
  RETURNING 1$$), 'error:23514', 'an ignore without a reason is refused');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, ignore_reason, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'otp', 'Payment', 'You paid {amount}', repeat('2', 64))
  RETURNING 1$$), 'error:23514', 'a reason is only for an ignore');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'internal', 'Transfer', 'Moved {amount}', repeat('3', 64))
  RETURNING 1$$), 'error:23514', 'an internal transfer needs its direction');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, direction, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'out', 'Payment', 'You paid {amount}', repeat('4', 64))
  RETURNING 1$$), 'error:23514', 'a direction is only for an internal transfer');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', 'XYZ')
  RETURNING 1$$), 'error:23514', 'a skeleton hash must be 64 lowercase hex characters');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash, status, confirmed_at)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', repeat('5', 64), 'provisional', now())
  RETURNING 1$$), 'error:23514', 'a provisional template can''t be confirmed');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'bogus', 'Payment', 'You paid {amount}', repeat('6', 64))
  RETURNING 1$$), 'error:23514', 'an unknown kind is refused');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash, status)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', repeat('7', 64), 'maybe')
  RETURNING 1$$), 'error:23514', 'an unknown status is refused');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, ignore_reason, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'ignore', 'spam', 'OTP', 'Your code is {amount}', repeat('8', 64))
  RETURNING 1$$), 'error:23514', 'an unknown ignore reason is refused');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', repeat('x', 2001), 'You paid {amount}', repeat('9', 64))
  RETURNING 1$$), 'error:23514', 'a title over 2,000 characters is refused');

-- and what it may hold: each kind's own shape goes in
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, ignore_reason, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'ignore', 'otp', 'OTP', 'Your code is {amount}', repeat('e', 64))
  RETURNING 1$$), '1', 'an ignore with its reason is a template');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, direction, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'internal', 'in', 'Transfer', 'Received {amount}', repeat('f', 64))
  RETURNING 1$$), '1', 'an internal transfer with its direction is a template');
SELECT is(pg_temp.as_app(:a, $$INSERT INTO parse_templates (id, user_id, package, kind, title_template, text_template, skeleton_hash)
  VALUES (gen_random_uuid(), '00000000-0000-4000-8000-00000000000a', 'my.com.tngdigital.ewallet', 'out', 'Payment', 'You paid {amount}', repeat('0', 64))
  RETURNING status::text$$), 'provisional', 'a new template starts provisional');

-- ── what the API's role may change: its status and account, never what the template is ─────────

SELECT is(pg_temp.as_app(:a, $$WITH u AS (UPDATE parse_templates SET status = 'active', confirmed_at = now()
  WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1) SELECT count(*)::text FROM u$$), '1',
  'app_user can confirm its status, with the time');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET kind = 'in' WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'app_user can''t change a template''s kind');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET text_template = 'You received {amount}' WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'app_user can''t reword a template in place');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET skeleton_hash = repeat('b', 64) WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'nor change its skeleton');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET package = 'com.other' WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'nor its app');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET version = 1 WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'nor set its version, which only the trigger does');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET user_id = '00000000-0000-4000-8000-00000000000b' WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'nor give it to someone else');
SELECT is(pg_temp.as_app(:a, $$DELETE FROM parse_templates WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$),
  'error:42501', 'a template is never deleted');
SELECT is((SELECT text_template FROM parse_templates WHERE id = '00000000-0000-4000-8000-0000000004a0'), 'You paid {amount}',
  'the wording is as it was');

-- the version moves with each change, for the offline copy (B07)
SELECT version AS templ_v0 FROM parse_templates WHERE id = '00000000-0000-4000-8000-0000000004a0' \gset
SELECT cmp_ok(pg_temp.as_app(:a, $$UPDATE parse_templates SET account_id = '00000000-0000-4000-8000-0000000001a0'
  WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING version::text$$)::bigint, '>', :templ_v0::bigint,
  'a template takes a newer version when it changes');
SELECT is((SELECT account_id FROM parse_templates WHERE id = '00000000-0000-4000-8000-0000000004a0'),
  '00000000-0000-4000-8000-0000000001a0'::uuid, 'its account is set');
SELECT is(pg_temp.as_app(:a, $$UPDATE parse_templates SET account_id = '00000000-0000-4000-8000-0000000001b0'
  WHERE id = '00000000-0000-4000-8000-0000000004a0' RETURNING 1$$), 'error:23503',
  'its account can''t be someone else''s');

-- ── bank_events.parsed_by names one of its own person's templates ───────────────────────────────

SELECT is(pg_temp.as_app(:a, $$UPDATE bank_events SET parsed_by = '00000000-0000-4000-8000-0000000004b0'
  WHERE id = '00000000-0000-5000-8000-0000000000ea' RETURNING 1$$), 'error:23503',
  'an event can''t be read by someone else''s template');
SELECT is(pg_temp.as_app(:a, $$UPDATE bank_events SET parsed_by = gen_random_uuid()
  WHERE id = '00000000-0000-5000-8000-0000000000ea' RETURNING 1$$), 'error:23503',
  'nor by a template that doesn''t exist');
SELECT is(pg_temp.as_app(:a, $$UPDATE bank_events SET parsed_by = '00000000-0000-4000-8000-0000000004a0'
  WHERE id = '00000000-0000-5000-8000-0000000000ea' RETURNING 1$$), '1',
  'an event can be read by its person''s own template');
SELECT is((SELECT parsed_by FROM bank_events WHERE id = '00000000-0000-5000-8000-0000000000ea'),
  '00000000-0000-4000-8000-0000000004a0'::uuid, 'and it is recorded');

-- ── a removal takes the templates, and the events that named them (D98) ─────────────────────────

UPDATE bank_events SET parsed_by = '00000000-0000-4000-8000-0000000004b0'
  WHERE id = '00000000-0000-5000-8000-0000000000eb';
SELECT lives_ok('DELETE FROM auth_user WHERE id = ''00000000-0000-4000-8000-00000000000b''',
  'removing Ben removes his template and the event that named it');
SELECT is((SELECT count(*)::int FROM parse_templates WHERE user_id = '00000000-0000-4000-8000-00000000000b'), 0,
  'and none of his templates are left');

SELECT * FROM finish();
ROLLBACK;

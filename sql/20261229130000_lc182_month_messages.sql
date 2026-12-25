-- LC182 (9.130.0, 25 Dec 2026): the automatic messages of the coach chat fit the road "first the month, then the year" (asked by Kyenzo on 24 Dec 2026).
--   pro         somebody just got Pro: it sold VIP on the first day; now it opens "Your month of Pro" (LC174: one goal, three steps a week, the numbers at the end)
--   trial       the free days: the same page, week one
--   day7        after a week in the free app: one month of Pro (was: a free trial). The page behind it names the price and the free days of that account
--   book_trial  a book buyer, three days later: the same
-- A text that Kyenzo changed himself in Coach inbox > Automated messages stays as it is: only the old standard text is replaced.
-- The long lines stand, word for word, in data/i18n/auto (18 languages; node tests/lc148_unit.test.js checks it).

update public.lc72_auto set updated_at = now(), cta_label = 'Pick my goal', cta_href = '#my-month',
  body = 'Welcome to Pro, {name}! Every course and every level is open now.' || chr(10) || chr(10)
      || 'Pick one goal for this month. You get three small steps a week for it, and at the end you see your own numbers, before and after.' || chr(10) || chr(10)
      || 'Stuck on something? Write me here. I read every message myself.'
where event = 'pro' and body like 'Welcome to Pro, {name}! You now have the whole library, the 24/7 coach and 10 tokens a day.%';

update public.lc72_auto set updated_at = now(), cta_label = 'Pick my goal', cta_href = '#my-month',
  body = 'Welcome, {name}! Your free days of Pro have started: every course and every level is open.' || chr(10) || chr(10)
      || 'Use them well. Pick one goal, do the three small steps of week one, and you know if this works for you.' || chr(10) || chr(10)
      || 'Stuck on something? Write me here. I read every message myself.'
where event = 'trial' and body like 'Welcome, {name}! Your 7-day Pro trial is on.%';

update public.lc72_auto set updated_at = now(), cta_label = 'See my first month', cta_href = '#upgrades',
  body = 'One week in, {name}. {progress}' || chr(10) || chr(10)
      || 'My advice for the next step: one month of Pro. Every course level opens, and the app coaches you on every game you play. At the end of the month you see your own numbers, before and after.'
where event = 'day7' and body like 'One week in, {name}. {progress}%Try it 7 days for free: EUR 0 today, cancel any time.';

update public.lc72_auto set updated_at = now(), cta_label = 'See my first month', cta_href = '#upgrades',
  body = 'Hi {name}, how is the book going? You have read how MSPC and the Working Points work. Pro lets the app do it with your own games: every review, every course level and a schedule built on your leaks.' || chr(10) || chr(10)
      || 'Try it for one month. You cancel in one tap.'
where event = 'book_trial' and body like 'Hi {name}, how is the book going?%Try it 7 days for EUR 0, cancel in one tap.';

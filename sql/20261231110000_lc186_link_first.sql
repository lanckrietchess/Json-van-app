-- LC186 (build 9.132.0, 25 December 2026): the link is the normal way again, asking for the username is the choice next to it.
-- Asked by Kyenzo on 25 December 2026: "dat mijn oude flow ook terugkomt, dat ik ze gewoon een link stuur en de app doet alles zelf ... Maar hou ook deze flow dat ik manueel de berichten kan doen."
-- Additive and safe to run more than once; run after LC185. Tests: python3 tests/lc185_sql.test.py
--
-- The conversation script of LC138 / LC185 keeps both ways. New: without a choice of his own the answer to "what have you already tried?" ends with their personal
-- app link (the app asks the name, reviews the last lost game, makes the schedule and offers the first month). With "I talk to them myself" (ask_on) it ends with the
-- question for their username, as since 9.131.0. Only the default of ask_on changes; every text stays as it was, and a choice he saved himself wins.

create or replace function public._lc138_script(p_ws uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('on', true, 'ask_on', false,
    'tried', 'And what have you already tried to fix that?',
    'puzzles', 'I hear that a lot, but I tried it myself and it didn''t work at all. It''s nice to know how to sacrifice your queen, but then you have no clue how to get into the positions that allow you to sacrifice your queen. So it never made sense to me.',
    'videos', 'I hear that a lot. Videos show you what a strong player thinks, but in your own games you still play on instinct. Knowing an idea is not the same as finding it at the board.',
    'openings', 'I hear that a lot. Lines help, but after move 10 your opponent leaves the book and you are on your own. Openings only pay off when you know what to do in the middlegame they lead to.',
    'play', 'I hear that a lot. Playing more only helps when you look at why you lose. Otherwise you make the same mistakes, just faster.',
    'courses', 'I hear that a lot. Courses and books are full of good ideas, but without one fixed way of thinking during the game you don''t use them when it counts.',
    'coach', 'Good, a coach helps. Lessons stick best when you have one fixed way of thinking that you use on every move, also between the lessons.',
    'engine', 'I hear that a lot. The engine shows the best move, but not why you didn''t see it. Without the why, the same mistake comes back next week.',
    'nothing', 'That''s honest, and it''s a good place to start: no bad habits from random methods yet.',
    'other', 'I get that. What changed everything for me was one fixed way of thinking on every move, and looking at why I lost my own games.',
    'ask', 'Let me show you what I mean: I''ll review your last lost game for free and make you a personal training schedule. What''s your Chess.com or Lichess username?',
    'named', 'Got it, thanks! Open this and you see the move that cost you your last lost game. Your training schedule comes right after: {app_link}',
    'noname', 'No problem, I only need it to look up your last games. You can also fill it in yourself here, your review starts right away: {app_link}',
    'quiet', 'No worries if you''re busy. You can also start without me: open this, fill in your username, and you see the move that cost you your last lost game: {app_link}')
  || coalesce((select settings -> 'dm_script' from public.smm_workspaces where id = p_ws), '{}'::jsonb) $$;
revoke all on function public._lc138_script(uuid) from public, anon, authenticated;

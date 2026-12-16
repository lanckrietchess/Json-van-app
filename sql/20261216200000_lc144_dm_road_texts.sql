-- 9.110.0 (16 Dec 2026, asked by Kyenzo): the DM road's messages in his own words.
--   wait_body  (after the review, with the two tour buttons): his story, the ask for feedback, the 10-then-90 schedule, the tour first
--   plan_body  (after the tour, with "Continue to my training schedule"): what other sites charge versus free here
--   offer_body (after the schedule): Pro, less than EUR 4 a week billed yearly (true while the yearly price is EUR 199.50 = EUR 3.84 a week)
--   lc141.on = false: the separate thank-you / feedback message after the offer is off; the feedback ask is in wait_body now.
-- Settings only (lc129_cfg.settings), no function changes. Kyenzo can edit every text in #dm-funnel; this sets the starting words.
update public.lc129_cfg
set settings = jsonb_set(
    jsonb_set(coalesce(settings, '{}'::jsonb), '{lc138}',
      coalesce(settings -> 'lc138', '{}'::jsonb) || jsonb_build_object(
        'wait_body',
          'I went from 304 Elo to 2105 myself in less than 3 years, and one of my students gained 630 Elo in 6 weeks. Everything I learned along the way is now inside this one app.' || chr(10) || chr(10)
          || 'I''m confident it works and that it will help a lot of players, but I would really appreciate your feedback: what you like, what should be better, and any ideas you have. Use the Feedback button at the top of this chat, or just tell me here in the DMs.' || chr(10) || chr(10)
          || 'Now, your personal training schedule. I''ll analyse your last 100 games: first 10, then the other 90. Even 10 takes a few minutes, so take the app tour first.',
        'plan_body',
          'On other sites you pay every month for game reviews and puzzles. Here they are free.' || chr(10) || chr(10)
          || 'And to have your last 100 games analysed and a personal training schedule made for you, a private coach would charge you hundreds of euros, if not thousands. Here you get that for free too.' || chr(10) || chr(10)
          || 'Your schedule is being built from your games right now. Tap below as soon as it is ready.',
        'offer_body',
          'Having analysed everything about you, I highly suggest Pro. You get everything you just saw and every feature in the app, for a fraction of the price of a personal coach: less than €4 a week, billed yearly.'
      )),
    '{lc141}', coalesce(settings -> 'lc141', '{}'::jsonb) || '{"on": false}'::jsonb)
where id = 1;

-- LC116 (build 9.86.0): the two DM e-book buyers of 28 / 29 Nov 2026. Idempotent; ran live on 2 Dec 2026.
-- somethingcoolandmassive@gmail.com: grant present (stripe, 28 Nov) and lc70_open answers 'owned' for that account; the app's sign-in
--   was the problem (one refresh at a time since 9.86.0), nothing to change in the data.
-- djig0889@gmail.com paid on 29 Nov 10:31 UTC but has no account; raseshbest@gmail.com signed up with Google on the same Android phone at
--   10:35 UTC. Kyenzo approved on 2 Dec 2026 to give that account the book too; the payer's own grant stays.
insert into public.lc70_grants (email, item_id, source, ref, amount_cents)
select 'raseshbest@gmail.com', 'blueprint-2000', 'owner', 'moved-from:djig0889@gmail.com', null
where not exists (select 1 from public.lc70_grants where email = 'raseshbest@gmail.com' and item_id = 'blueprint-2000');

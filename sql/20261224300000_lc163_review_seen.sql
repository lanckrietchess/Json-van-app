-- LC163 (9.125.0, SQL only): three more steps of the first road, so the biggest leak can be measured.
--   review_seen    the first mistake of their own game is on the screen. first_review_done only counts who went through ALL of it (and, before
--                  9.125.0, also who had no games at all), so nobody could tell whether the first review reaches people.
--   schedule_work  a tap on "Work on this" in the training schedule; schedule_paid: a tap on the paid course there. The app sent these since
--                  9.120.0 under names this list did not know, so they were never stored.
-- Additive: only the list of allowed step names grows. It may run more than once.
do $fs$ begin
  if to_regclass('public.lc94_funnel') is not null then
    alter table public.lc94_funnel drop constraint if exists lc94_funnel_step;
    alter table public.lc94_funnel add constraint lc94_funnel_step check (step in ('landing','iab_open','first_open','name_entered','first_review_done','signed_in',
      'install','day2_return','paywall_seen','checkout_started','paid','day7_return','day30_return','kids_visit','kids_start','kids_active3','calm_start','calm_active3',
      'arm_app','arm_landing','dm_open','dm_claim','gate_seen','gate_install','gate_skip','app_tour_done','plan_seen','pro_tour_done','dm_demo',
      'review_seen','schedule_work','schedule_paid'));
  end if;
end $fs$;

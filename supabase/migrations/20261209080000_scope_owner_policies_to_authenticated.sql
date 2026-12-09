-- Owner policies on tables that sparky_worker also reads were bound TO public, so the worker role
-- matched two permissive policies per command (invariant: no overlapping permissive policies).
-- Only signed-in users can satisfy auth.uid() = user_id, so binding them to authenticated changes
-- no access: anon and sparky_worker never passed the owner check.

ALTER POLICY "Users see own reconciliations" ON public.daily_reconciliations TO authenticated;
ALTER POLICY "Users manage own oura" ON public.oura_daily_summary TO authenticated;
ALTER POLICY "Users see own strava activities" ON public.strava_activities TO authenticated;
ALTER POLICY "Users manage own settings" ON public.user_settings TO authenticated;
ALTER POLICY "Users can manage own behavioral patterns" ON public.vanguard_behavioral_patterns TO authenticated;
ALTER POLICY "Users can manage their own stream" ON public.vanguard_stream TO authenticated;
ALTER POLICY "Users manage own wiki pages" ON public.vanguard_wiki_pages TO authenticated;
ALTER POLICY "Users manage own wiki review items" ON public.vanguard_wiki_review_items TO authenticated;

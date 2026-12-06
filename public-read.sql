-- Run once in Supabase SQL Editor: anyone can VIEW pins, likes, comments and names.
-- Only approved, signed-in residents can add pins, likes, comments or photos (unchanged).
drop policy if exists "pins read" on public.pins;
drop policy if exists "likes read" on public.likes;
drop policy if exists "comments read" on public.comments;
drop policy if exists "profiles read" on public.profiles;
create policy "pins read" on public.pins for select using (true);
create policy "likes read" on public.likes for select using (true);
create policy "comments read" on public.comments for select using (true);
create policy "profiles read" on public.profiles for select using (true);

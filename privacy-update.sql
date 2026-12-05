-- Run once in Supabase SQL Editor: makes the whole site visible ONLY to approved residents.
drop policy if exists "pins read" on public.pins;
drop policy if exists "likes read" on public.likes;
drop policy if exists "comments read" on public.comments;
drop policy if exists "profiles read" on public.profiles;
create policy "pins read" on public.pins for select to authenticated using (public.is_approved());
create policy "likes read" on public.likes for select to authenticated using (public.is_approved());
create policy "comments read" on public.comments for select to authenticated using (public.is_approved());
create policy "profiles read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_approved());

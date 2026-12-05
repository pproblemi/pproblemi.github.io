-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Resident' check (char_length(display_name) between 1 and 30),
  approved boolean not null default false
);
create table public.pins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 400),
  lat double precision not null check (lat between 41.983 and 42.023),
  lng double precision not null check (lng between 22.148 and 22.209),
  place text not null default '' check (char_length(place) <= 200),
  image_path text,
  created_at timestamptz not null default now()
);
create table public.likes (
  pin_id uuid not null references public.pins(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (pin_id, user_id)
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles (id, display_name) values (new.id, 'Resident ' || substr(new.id::text, 1, 4)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.is_approved() returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select approved from public.profiles where id = auth.uid()), false) $$;

alter table public.profiles enable row level security;
alter table public.pins enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;

create policy "profiles read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_approved());
create policy "own name update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "pins read" on public.pins for select to authenticated using (public.is_approved());
create policy "pins add" on public.pins for insert to authenticated with check (user_id = auth.uid() and public.is_approved());
create policy "pins edit" on public.pins for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "pins delete" on public.pins for delete to authenticated using (user_id = auth.uid());

create policy "likes read" on public.likes for select to authenticated using (public.is_approved());
create policy "likes add" on public.likes for insert to authenticated with check (user_id = auth.uid() and public.is_approved());
create policy "likes delete" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "comments read" on public.comments for select to authenticated using (public.is_approved());
create policy "comments add" on public.comments for insert to authenticated with check (user_id = auth.uid() and public.is_approved());
create policy "comments delete" on public.comments for delete to authenticated using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pin-images', 'pin-images', true, 2097152, array['image/jpeg']) on conflict (id) do nothing;
create policy "pin images upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'pin-images' and (storage.foldername(name))[1] = auth.uid()::text and public.is_approved());
create policy "pin images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'pin-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Explicit API access (needed when "Grant API access to new tables automatically" is off)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.pins, public.likes, public.comments to anon, authenticated;
grant insert, update, delete on public.pins to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert, delete on public.comments to authenticated;
grant update (display_name) on public.profiles to authenticated;

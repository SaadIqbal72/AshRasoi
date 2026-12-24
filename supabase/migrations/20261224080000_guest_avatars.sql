-- Guests can add a profile photo on the website (My account > Your profile).
-- The photo sits in a public bucket under "<user id>/", and its address is kept on the profile.
alter table public.profiles add column if not exists avatar_url text check (avatar_url is null or length(avatar_url) <= 500);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guest-avatars', 'guest-avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "guests add their photo" on storage.objects;
drop policy if exists "guests change their photo" on storage.objects;
drop policy if exists "guests remove their photo" on storage.objects;
drop policy if exists "guests see their photo files" on storage.objects;
create policy "guests add their photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'guest-avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "guests change their photo" on storage.objects for update to authenticated
  using (bucket_id = 'guest-avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "guests remove their photo" on storage.objects for delete to authenticated
  using (bucket_id = 'guest-avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy "guests see their photo files" on storage.objects for select to authenticated
  using (bucket_id = 'guest-avatars' and split_part(name, '/', 1) = (select auth.uid())::text);

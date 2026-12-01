-- Illustration uploads (optional). Run after schema.sql.
-- Creates a public "illustrations" bucket. Anyone can view the images; only
-- the host can upload, replace or delete them.
-- If this file errors on your Supabase version, create the bucket by hand:
-- Storage > New bucket > name "illustrations" > Public bucket ON, then run
-- only the policy statements below.

insert into storage.buckets (id, name, public)
values ('illustrations', 'illustrations', true)
on conflict (id) do nothing;

drop policy if exists "host uploads illustrations" on storage.objects;
drop policy if exists "host updates illustrations" on storage.objects;
drop policy if exists "host deletes illustrations" on storage.objects;

create policy "host uploads illustrations" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'illustrations' and public.is_admin());
create policy "host updates illustrations" on storage.objects
  for update to authenticated
  using (bucket_id = 'illustrations' and public.is_admin());
create policy "host deletes illustrations" on storage.objects
  for delete to authenticated
  using (bucket_id = 'illustrations' and public.is_admin());

/*
# Certificate storage bucket

1. Storage
- Creates public bucket `certificados` for the bank certificate PDF.
- Public read (all clients can download); authenticated admin can upload/delete.
*/

insert into storage.buckets (id, name, public)
values ('certificados', 'certificados', true)
on conflict (id) do nothing;

drop policy if exists "certificados public read" on storage.objects;
create policy "certificados public read" on storage.objects
for select to anon, authenticated
using (bucket_id = 'certificados');

drop policy if exists "certificados admin write" on storage.objects;
create policy "certificados admin write" on storage.objects
for all to authenticated
using (bucket_id = 'certificados')
with check (bucket_id = 'certificados');

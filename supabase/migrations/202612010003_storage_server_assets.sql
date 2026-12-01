-- Public read access for published server branding assets.
-- Object key convention: <owner-user-uuid>/<server-uuid>/<filename>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('server-assets', 'server-assets', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "Server assets are publicly readable"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'server-assets');

create policy "Owners upload assets to their own servers"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'server-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.servers s
    where s.id::text = (storage.foldername(name))[2]
      and s.owner_id = (select auth.uid())
  )
);

create policy "Owners update assets on their own servers"
on storage.objects for update
to authenticated
using (
  bucket_id = 'server-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.servers s
    where s.id::text = (storage.foldername(name))[2]
      and s.owner_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'server-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.servers s
    where s.id::text = (storage.foldername(name))[2]
      and s.owner_id = (select auth.uid())
  )
);

create policy "Owners delete assets on their own servers"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'server-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.servers s
    where s.id::text = (storage.foldername(name))[2]
      and s.owner_id = (select auth.uid())
  )
);

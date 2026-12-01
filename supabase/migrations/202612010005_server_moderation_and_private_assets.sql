-- Prevent server owners from self-publishing, self-verifying, or self-featuring listings.
-- Staff and trusted service-role jobs remain able to change moderation fields.
create or replace function public.protect_server_moderation_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
     and old.owner_id = (select auth.uid())
     and not (select public.has_staff_role()) then
    if new.visibility is distinct from old.visibility
       or new.verification_status is distinct from old.verification_status
       or new.is_featured is distinct from old.is_featured then
      raise exception using
        errcode = '42501',
        message = 'Only staff can change server visibility, verification status, or featured status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_server_moderation_fields on public.servers;
create trigger protect_server_moderation_fields
before update on public.servers
for each row execute function public.protect_server_moderation_fields();

-- Keep draft/private server images private; signed URLs should be issued only after
-- the caller passes the storage.objects SELECT policy.
update storage.buckets set public = false where id = 'server-assets';

drop policy if exists "Server assets are publicly readable" on storage.objects;
create policy "Published server assets and owner assets are readable"
on storage.objects for select
to anon, authenticated
using (
  bucket_id = 'server-assets'
  and exists (
    select 1
    from public.servers s
    where s.id::text = (storage.foldername(name))[2]
      and s.owner_id::text = (storage.foldername(name))[1]
      and (
        s.visibility = 'published'
        or s.owner_id = (select auth.uid())
        or (select public.has_staff_role())
      )
  )
);

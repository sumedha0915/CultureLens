-- =============================================================================
-- CultureLens Migration 003: Private Storage Buckets for Community Media
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'cultural-audio-private',
    'cultural-audio-private',
    false,
    52428800,
    array['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac']
  ),
  (
    'cultural-media-private',
    'cultural-media-private',
    false,
    15728640,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "audio_private_upload_own_folder" on storage.objects;
create policy "audio_private_upload_own_folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('cultural-audio-private', 'cultural-media-private')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "audio_private_read_own_or_mod" on storage.objects;
create policy "audio_private_read_own_or_mod"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id in ('cultural-audio-private', 'cultural-media-private')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_moderator(auth.uid())
    )
  );

drop policy if exists "audio_private_delete_own_or_mod" on storage.objects;
create policy "audio_private_delete_own_or_mod"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('cultural-audio-private', 'cultural-media-private')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_moderator(auth.uid())
    )
  );

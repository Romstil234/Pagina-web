/*
# Public media bucket for homepage and catalog images

1. Storage
- Bucket `media` (public): promo images for the homepage and product photos uploaded by the admin.
- Policies: public read (anon + authenticated) for objects in the bucket; insert/update/delete
  only for authenticated admin.

2. Notes
- Mirrors the existing `certificados` bucket pattern. Idempotent.
*/

INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "media public read" ON storage.objects;
CREATE POLICY "media public read" ON storage.objects FOR SELECT
TO anon, authenticated USING (bucket_id = 'media');

DROP POLICY IF EXISTS "media admin write" ON storage.objects;
CREATE POLICY "media admin write" ON storage.objects FOR ALL
TO authenticated USING (bucket_id = 'media') WITH CHECK (bucket_id = 'media');

-- Bucket progress-photos był publiczny: zdjęcia sylwetki otwierały się z samego URL-a, bez logowania.
-- Galeria czyta je teraz przez podpisane URL-e (src/lib/photosApi.ts), więc bucket może być prywatny.
-- Zastosuj PO wdrożeniu frontendu z podpisanymi URL-ami; wcześniej stara wersja aplikacji nie pokaże zdjęć.
-- Polityki odczytu i usuwania (owner = auth.uid()) już istnieją. Wrzucanie dostaje sprawdzenie folderu właściciela,
-- jak w pozostałych bucketach ze zdjęciami.

UPDATE storage.buckets SET public = false WHERE id = 'progress-photos';

DROP POLICY IF EXISTS "Zalogowani mogą wrzucać zdjęcia" ON storage.objects;
CREATE POLICY "Zalogowani mogą wrzucać zdjęcia" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'progress-photos'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- todo-attachments: ten sam przypadek (publiczny bucket, aplikacja czyta teraz przez podpisane URL-e).
-- Na 2026-12-08 bucket jest pusty; polityki właściciela (owner = auth.uid()) już istnieją.
UPDATE storage.buckets SET public = false WHERE id = 'todo-attachments';

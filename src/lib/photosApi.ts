import { supabase } from './supabase';
import type { Tables, Json } from './database.types';

export type ProgressPhoto = Tables<'progress_photos'>;

const BUCKET = 'progress-photos';
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Storage path from a stored URL: public (`/object/public/…`) or signed (`/object/sign/…?token=`). */
export function progressPhotoPath(url: string): string | null {
  const match = url.match(new RegExp(`/object/(?:public|sign)/${BUCKET}/([^?#]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** Rows keep the URL saved at upload; the gallery shows short-lived signed URLs instead. */
export async function listProgressPhotos(userId: string): Promise<ProgressPhoto[]> {
  const { data, error } = await supabase
    .from('progress_photos')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: true });
  if (error) throw error;
  return signProgressPhotos(data ?? []);
}

/** Replaces stored photo URLs with signed ones (1 h); the bucket is private. */
export async function signProgressPhotos(
  rows: ProgressPhoto[],
  client: Pick<typeof supabase, 'storage'> = supabase,
): Promise<ProgressPhoto[]> {
  const paths = [...new Set(rows.flatMap((r) => [r.image_url, r.thumbnail_url])
    .map((u) => (u ? progressPhotoPath(u) : null))
    .filter((p): p is string => !!p))];
  if (paths.length === 0) return rows;

  const { data: signed, error: signError } = await client.storage
    .from(BUCKET)
    .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
  if (signError) throw signError;
  const byPath = new Map((signed ?? []).filter((s) => s.signedUrl && s.path).map((s) => [s.path as string, s.signedUrl]));
  const sign = (u: string | null) => {
    const path = u ? progressPhotoPath(u) : null;
    return (path && byPath.get(path)) || u;
  };
  return rows.map((r) => ({ ...r, image_url: sign(r.image_url) ?? r.image_url, thumbnail_url: sign(r.thumbnail_url) }));
}

export async function insertProgressPhoto(input: {
  userId: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  date: string;
}): Promise<void> {
  const { error } = await supabase.from('progress_photos').insert({
    user_id: input.userId,
    image_url: input.imageUrl,
    thumbnail_url: input.thumbnailUrl,
    date: input.date,
  });
  if (error) throw error;
}

export async function deleteProgressPhoto(userId: string, id: string): Promise<void> {
  const { error } = await supabase
    .from('progress_photos')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function uploadProgressPhotoFile(
  userId: string,
  fileName: string,
  file: Blob,
): Promise<string> {
  const { error } = await supabase.storage.from(BUCKET).upload(fileName, file);
  if (error) throw error;
  // Saved only as a stable locator; progressPhotoPath() turns it back into the path to sign.
  return supabase.storage.from(BUCKET).getPublicUrl(fileName).data.publicUrl;
}

export async function removeProgressPhotoFiles(paths: string[]): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw error;
}

export async function updateProgressPhotoAnalysis(
  userId: string,
  photoId: string,
  analysis: Json,
): Promise<void> {
  const { error } = await supabase
    .from('progress_photos')
    .update({ ai_analysis: analysis })
    .eq('id', photoId)
    .eq('user_id', userId);
  if (error) throw error;
}



import { supabase } from '../supabase';
import type { Database } from '../database.types';
import { unwrap, unwrapList } from '../supabaseUtils';

export type TodoAttachmentRow = Database['public']['Tables']['todo_attachments']['Row'];

const BUCKET = 'todo-attachments';
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Storage path from a stored URL: public (`/object/public/…`) or signed (`/object/sign/…?token=`). */
export function attachmentPath(url: string): string | null {
  const match = url.match(new RegExp(`/object/(?:public|sign)/${BUCKET}/([^?#]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function withSignedUrls(rows: TodoAttachmentRow[]): Promise<TodoAttachmentRow[]> {
  const paths = rows.map((r) => attachmentPath(r.file_url)).filter((p): p is string => !!p);
  if (paths.length === 0) return rows;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
  if (error) throw new Error(error.message);
  const byPath = new Map((data ?? []).filter((s) => s.signedUrl && s.path).map((s) => [s.path as string, s.signedUrl]));
  return rows.map((r) => {
    const path = attachmentPath(r.file_url);
    return { ...r, file_url: (path && byPath.get(path)) || r.file_url };
  });
}

/** Rows keep the URL saved at upload; callers get short-lived signed URLs. */
export async function listAttachments(todoItemId: string): Promise<TodoAttachmentRow[]> {
  return withSignedUrls(unwrapList(
    await supabase
      .from('todo_attachments')
      .select('*')
      .eq('todo_item_id', todoItemId)
      .order('created_at', { ascending: true }),
  ));
}

export async function uploadAttachment(userId: string, todoItemId: string, file: File): Promise<TodoAttachmentRow> {
  const path = `${userId}/${todoItemId}/${Date.now()}_${file.name}`;
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
  if (upErr) throw new Error(upErr.message);
  // Saved only as a stable locator; attachmentPath() turns it back into the path to sign.
  const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path);

  const row = unwrap<TodoAttachmentRow>(
    await supabase
      .from('todo_attachments')
      .insert({
        todo_item_id: todoItemId,
        user_id: userId,
        file_name: file.name,
        file_url: publicUrl,
        file_size: file.size,
        mime_type: file.type || null,
      })
      .select()
      .single(),
  );
  return (await withSignedUrls([row]))[0];
}

export async function deleteAttachment(attachment: Pick<TodoAttachmentRow, 'id' | 'file_url'>): Promise<void> {
  const path = attachmentPath(attachment.file_url);
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  const { error } = await supabase.from('todo_attachments').delete().eq('id', attachment.id);
  if (error) throw new Error(error.message);
}

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { order, createSignedUrls, remove, deleteEq } = vi.hoisted(() => ({
  order: vi.fn(),
  createSignedUrls: vi.fn(),
  remove: vi.fn(),
  deleteEq: vi.fn(),
}));

vi.mock('../supabase', () => {
  const chain = { select: () => chain, eq: () => chain, order, delete: () => ({ eq: deleteEq }) };
  return {
    supabase: {
      from: () => chain,
      storage: { from: () => ({ createSignedUrls, remove }) },
    },
  };
});

import { attachmentPath, deleteAttachment, listAttachments } from './todoAttachments';

const BASE = 'https://x.supabase.co/storage/v1/object';

describe('todo attachments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the storage path from public and signed URLs', () => {
    expect(attachmentPath(`${BASE}/public/todo-attachments/u1/t1/1_plan%20A.pdf`)).toBe('u1/t1/1_plan A.pdf');
    expect(attachmentPath(`${BASE}/sign/todo-attachments/u1/t1/1_a.pdf?token=x`)).toBe('u1/t1/1_a.pdf');
    expect(attachmentPath('https://example.com/a.pdf')).toBeNull();
  });

  it('lists attachments with signed URLs', async () => {
    order.mockResolvedValue({ data: [{ id: 'a1', file_url: `${BASE}/public/todo-attachments/u1/t1/1_a.pdf` }], error: null });
    createSignedUrls.mockResolvedValue({ data: [{ path: 'u1/t1/1_a.pdf', signedUrl: 'https://signed/a' }], error: null });
    const rows = await listAttachments('t1');
    expect(rows[0].file_url).toBe('https://signed/a');
  });

  it('deletes the file behind a signed URL', async () => {
    deleteEq.mockResolvedValue({ error: null });
    await deleteAttachment({ id: 'a1', file_url: `${BASE}/sign/todo-attachments/u1/t1/1_a.pdf?token=x` });
    expect(remove).toHaveBeenCalledWith(['u1/t1/1_a.pdf']);
  });
});

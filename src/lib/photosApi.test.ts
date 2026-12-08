import { beforeEach, describe, expect, it, vi } from 'vitest';

const { order, createSignedUrls } = vi.hoisted(() => ({ order: vi.fn(), createSignedUrls: vi.fn() }));

vi.mock('./supabase', () => {
  const chain = { select: () => chain, eq: () => chain, order };
  return {
    supabase: {
      from: () => chain,
      storage: { from: () => ({ createSignedUrls }) },
    },
  };
});

import { listProgressPhotos, progressPhotoPath } from './photosApi';

const BASE = 'https://x.supabase.co/storage/v1/object';

describe('progressPhotoPath', () => {
  it('reads the path from public and signed URLs', () => {
    expect(progressPhotoPath(`${BASE}/public/progress-photos/u1/1700.jpg`)).toBe('u1/1700.jpg');
    expect(progressPhotoPath(`${BASE}/sign/progress-photos/u1/1700_thumb.jpg?token=abc`)).toBe('u1/1700_thumb.jpg');
  });

  it('returns null for URLs outside the bucket', () => {
    expect(progressPhotoPath('https://example.com/a.jpg')).toBeNull();
    expect(progressPhotoPath(`${BASE}/public/meal-photos/u1/a.jpg`)).toBeNull();
  });
});

describe('listProgressPhotos', () => {
  beforeEach(() => vi.clearAllMocks());

  it('replaces stored URLs with signed ones', async () => {
    order.mockResolvedValue({
      data: [{ id: 'p1', image_url: `${BASE}/public/progress-photos/u1/a.jpg`, thumbnail_url: `${BASE}/public/progress-photos/u1/a_t.jpg` }],
      error: null,
    });
    createSignedUrls.mockResolvedValue({
      data: [
        { path: 'u1/a.jpg', signedUrl: 'https://signed/a' },
        { path: 'u1/a_t.jpg', signedUrl: 'https://signed/a_t' },
      ],
      error: null,
    });

    const rows = await listProgressPhotos('u1');
    expect(createSignedUrls).toHaveBeenCalledWith(['u1/a.jpg', 'u1/a_t.jpg'], 3600);
    expect(rows[0]).toMatchObject({ image_url: 'https://signed/a', thumbnail_url: 'https://signed/a_t' });
  });

  it('skips signing when there are no photos', async () => {
    order.mockResolvedValue({ data: [], error: null });
    expect(await listProgressPhotos('u1')).toEqual([]);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
});

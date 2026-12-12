import { api } from 'src/admin/lib/api-client';

// ----------------------------------------------------------------------

export type UploadedFile = { url: string; name: string; size: number };

export const MAX_UPLOAD_FILES = 10;
export const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
export const UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

export const uploadService = {
  /** Uploads images; resolves to their "/uploads/…" URLs. */
  images: async (files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    const res = await api.post<{ files: UploadedFile[] }>('/uploads', form);
    return res.files.map((f) => f.url);
  },
};

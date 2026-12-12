import { useState, useCallback } from 'react';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { uploadService, MAX_UPLOAD_SIZE, MAX_UPLOAD_FILES } from 'src/admin/services/upload-service';

import { toast } from 'src/admin/components/snackbar';

// ----------------------------------------------------------------------

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Validates and uploads images (from a file picker or a drag & drop).
 * `upload` resolves to the "/uploads/…" URLs, or null when nothing was uploaded.
 */
export function useImageUpload() {
  const [uploading, setUploading] = useState(false);

  const upload = useCallback(async (input: File[] | FileList | null | undefined) => {
    const files = Array.from(input ?? []);
    if (!files.length) return null;

    const wrongType = files.find((f) => !IMAGE_TYPES.includes(f.type));
    if (wrongType) {
      toast.error(`${wrongType.name}: only JPG, PNG, WEBP or GIF images`);
      return null;
    }
    const tooBig = files.find((f) => f.size > MAX_UPLOAD_SIZE);
    if (tooBig) {
      toast.error(`${tooBig.name} is larger than 5 MB`);
      return null;
    }
    if (files.length > MAX_UPLOAD_FILES) {
      toast.error(`Pick up to ${MAX_UPLOAD_FILES} images at a time`);
      return null;
    }

    setUploading(true);
    try {
      const urls = await uploadService.images(files);
      toast.success(`Uploaded ${urls.length} image${urls.length === 1 ? '' : 's'}`);
      return urls;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  return { upload, uploading };
}

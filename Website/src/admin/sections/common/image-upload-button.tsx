import type { ButtonProps } from '@mui/material/Button';

import { useRef } from 'react';

import Button from '@mui/material/Button';

import { UPLOAD_ACCEPT } from 'src/admin/services/upload-service';

import { Iconify } from 'src/admin/components/iconify';

import { useImageUpload } from './use-image-upload';

// ----------------------------------------------------------------------

type Props = Omit<ButtonProps, 'onClick'> & {
  multiple?: boolean;
  /** Called with the uploaded "/uploads/…" URLs. */
  onUploaded: (urls: string[]) => void;
};

/** Picks images from the computer, uploads them to the backend and returns their URLs. */
export function ImageUploadButton({
  multiple = false,
  onUploaded,
  children = 'Upload',
  ...other
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading } = useImageUpload();

  const handleFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (inputRef.current) inputRef.current.value = ''; // allow picking the same file again
    const urls = await upload(files);
    if (urls) onUploaded(urls);
  };

  return (
    <>
      <Button
        size="small"
        color="inherit"
        variant="outlined"
        startIcon={<Iconify icon="eva:cloud-upload-fill" />}
        loading={uploading}
        onClick={() => inputRef.current?.click()}
        {...other}
      >
        {children}
      </Button>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept={UPLOAD_ACCEPT}
        multiple={multiple}
        onChange={(event) => handleFiles(event.target.files)}
      />
    </>
  );
}

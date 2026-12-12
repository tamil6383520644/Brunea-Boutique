import type { Theme, SxProps } from '@mui/material/styles';

import { useWatch, useFormContext } from 'react-hook-form';

import Avatar from '@mui/material/Avatar';
import InputAdornment from '@mui/material/InputAdornment';

import { mediaUrl } from 'src/admin/lib/media-url';

import { Iconify } from 'src/admin/components/iconify';
import { Field } from 'src/admin/components/hook-form';

import { ImageUploadButton } from './image-upload-button';

// ----------------------------------------------------------------------

type Props = {
  name: string;
  label: string;
  sx?: SxProps<Theme>;
};

/** Single image: paste a URL or upload from the computer; shows a small preview. */
export function ImageUrlField({ name, label, sx }: Props) {
  const { control, setValue } = useFormContext();
  const value = useWatch({ control, name }) as string | undefined;

  return (
    <Field.Text
      name={name}
      label={label}
      placeholder="Upload, or paste an https:// link"
      helperText="JPG, PNG, WEBP or GIF, up to 5 MB"
      sx={sx}
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Avatar variant="rounded" src={mediaUrl(value)} sx={{ width: 32, height: 32 }}>
                <Iconify icon="solar:gallery-wide-bold" width={18} />
              </Avatar>
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <ImageUploadButton
                onUploaded={([url]) =>
                  setValue(name, url, { shouldValidate: true, shouldDirty: true })
                }
              />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

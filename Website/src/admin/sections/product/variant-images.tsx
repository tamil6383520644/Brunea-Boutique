import { useRef, useState, useEffect } from 'react';
import { useWatch, useFormContext } from 'react-hook-form';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { mediaUrl } from 'src/admin/lib/media-url';
import { UPLOAD_ACCEPT } from 'src/admin/services/upload-service';

import { Iconify } from 'src/admin/components/iconify';

import { useImageUpload } from '../common';

// ----------------------------------------------------------------------

/** Named photo slots per color. The view name is saved as the image's `alt`. */
export const PRODUCT_IMAGE_VIEWS = ['Front', 'Back', 'Left side', 'Right side'] as const;

export type VariantImage = { url: string; alt: string; is_primary: boolean };

/** Order: named views first, then extra photos; exactly one main image. */
export function normalizeImages(images: VariantImage[]): VariantImage[] {
  const views: readonly string[] = PRODUCT_IMAGE_VIEWS;
  const ordered = [
    ...PRODUCT_IMAGE_VIEWS.flatMap((view) => images.filter((img) => img.alt === view)),
    ...images.filter((img) => !views.includes(img.alt)),
  ];
  const mainIndex = Math.max(
    0,
    ordered.findIndex((img) => img.is_primary)
  );
  return ordered.map((img, i) => ({ ...img, is_primary: i === mainIndex }));
}

// ----------------------------------------------------------------------

export function VariantImages({ index }: { index: number }) {
  const name = `variants.${index}.images` as const;
  const { control, setValue, getValues, formState } = useFormContext();
  const images = (useWatch({ control, name }) as VariantImage[] | undefined) ?? [];

  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState('');
  const [showLink, setShowLink] = useState(false);

  // A file dropped next to a slot would make the browser open it and lose the form.
  useEffect(() => {
    const block = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, []);

  const fieldError = (
    formState.errors.variants as Record<number, { images?: unknown }> | undefined
  )?.[index]?.images as { message?: string; root?: { message?: string } } | undefined;
  const errorMessage = fieldError?.message ?? fieldError?.root?.message;

  const save = (next: VariantImage[]) =>
    setValue(name, normalizeImages(next), { shouldValidate: true, shouldDirty: true });

  const current = () => (getValues(name) as VariantImage[] | undefined) ?? [];

  // A named view holds one photo: uploading again replaces it.
  // normalizeImages makes the first photo (Front when present) main if none is chosen.
  const setView = (view: string, url: string) => {
    const others = current().filter((img) => img.alt !== view);
    const wasMain = current().find((img) => img.alt === view)?.is_primary ?? false;
    save([...others, { url, alt: view, is_primary: wasMain }]);
  };

  // Skip links already on this color so the same photo isn't added twice.
  const addExtras = (urls: string[]) => {
    const list = current();
    const fresh = urls.filter((url) => !list.some((img) => img.url === url));
    save([...list, ...fresh.map((url) => ({ url, alt: '', is_primary: false }))]);
  };

  // Watched values are copies of the form's values, so match by content, not identity.
  const same = (a: VariantImage, b: VariantImage) => a.url === b.url && a.alt === b.alt;

  const remove = (target: VariantImage) => save(current().filter((img) => !same(img, target)));

  const replace = (target: VariantImage, url: string) =>
    save(current().map((img) => (same(img, target) ? { ...img, url } : img)));

  const setMain = (target: VariantImage) =>
    save(current().map((img) => ({ ...img, is_primary: same(img, target) })));

  const addLink = () => {
    const url = link.trim();
    if (/^[a-z]:\\/i.test(url) || url.startsWith('file:')) {
      setLinkError('That is a file on your computer. Click a photo slot or drag the file onto it.');
      return;
    }
    if (!/^https?:\/\/\S+$/.test(url)) {
      setLinkError('Paste a web link that starts with https://');
      return;
    }
    addExtras([url]);
    setLink('');
    setLinkError('');
    setShowLink(false);
  };

  const extras = images.filter(
    (img) => !(PRODUCT_IMAGE_VIEWS as readonly string[]).includes(img.alt)
  );

  return (
    <Box sx={{ gridColumn: '1 / -1' }}>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        Photos
      </Typography>
      <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mb: 1.5 }}>
        Click a slot to choose a picture, or drag it from your computer onto the slot. JPG, PNG,
        WEBP or GIF, up to 5 MB.
      </Typography>

      <Box sx={{ gap: 1.5, display: 'flex', flexWrap: 'wrap' }}>
        {PRODUCT_IMAGE_VIEWS.map((view) => {
          const image = images.find((img) => img.alt === view);
          return (
            <PhotoSlot
              key={view}
              label={view}
              image={image}
              onUploaded={([url]) => setView(view, url)}
              onRemove={image ? () => remove(image) : undefined}
              onSetMain={image ? () => setMain(image) : undefined}
            />
          );
        })}

        {extras.map((image, i) => (
          <PhotoSlot
            key={`${image.url}-${i}`}
            label={`Extra ${i + 1}`}
            image={image}
            onUploaded={([url]) => replace(image, url)}
            onRemove={() => remove(image)}
            onSetMain={() => setMain(image)}
          />
        ))}

        <PhotoSlot
          label="More photos"
          multiple
          onUploaded={addExtras}
          icon="solar:gallery-add-bold"
        />
      </Box>

      <Box sx={{ mt: 1.5 }}>
        {showLink ? (
          <Box sx={{ gap: 1, display: 'flex', alignItems: 'flex-start', maxWidth: 560 }}>
            <TextField
              size="small"
              fullWidth
              autoFocus
              placeholder="https://example.com/photo.jpg"
              value={link}
              error={!!linkError}
              helperText={linkError || ' '}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addLink();
                }
              }}
            />
            <Button variant="outlined" color="inherit" onClick={addLink}>
              Add
            </Button>
            <Button color="inherit" onClick={() => setShowLink(false)}>
              Cancel
            </Button>
          </Box>
        ) : (
          <Button
            size="small"
            color="inherit"
            startIcon={<Iconify icon="eva:link-2-fill" />}
            onClick={() => setShowLink(true)}
          >
            Add from a web link
          </Button>
        )}
      </Box>

      {errorMessage && (
        <Typography variant="caption" component="div" sx={{ color: 'error.main', mt: 1 }}>
          {errorMessage}
        </Typography>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------

type PhotoSlotProps = {
  label: string;
  image?: VariantImage;
  multiple?: boolean;
  icon?: 'solar:camera-add-bold' | 'solar:gallery-add-bold';
  onUploaded: (urls: string[]) => void;
  onRemove?: () => void;
  onSetMain?: () => void;
};

const SLOT = { width: 120, height: 150 };

function PhotoSlot({
  label,
  image,
  multiple = false,
  icon = 'solar:camera-add-bold',
  onUploaded,
  onRemove,
  onSetMain,
}: PhotoSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading } = useImageUpload();
  const [dragOver, setDragOver] = useState(false);
  // URL that failed to load (e.g. a mistyped link); reset automatically when the URL changes.
  const [brokenUrl, setBrokenUrl] = useState('');
  const broken = !!image && brokenUrl === image.url;

  const handleFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []);
    if (inputRef.current) inputRef.current.value = '';
    const urls = await upload(multiple ? list : list.slice(0, 1));
    if (urls) onUploaded(urls);
  };

  const openPicker = () => !uploading && inputRef.current?.click();

  return (
    <Box sx={{ width: SLOT.width }}>
      <Box
        role="button"
        tabIndex={0}
        aria-label={image ? `Replace ${label} photo` : `Upload ${label} photo`}
        onClick={openPicker}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openPicker()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        sx={(theme) => ({
          ...SLOT,
          position: 'relative',
          overflow: 'hidden',
          cursor: 'pointer',
          borderRadius: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 0.5,
          color: 'text.disabled',
          bgcolor: 'background.neutral',
          border: `1px dashed ${theme.vars.palette.divider}`,
          transition: theme.transitions.create(['border-color', 'background-color']),
          '&:hover': { borderColor: theme.vars.palette.text.disabled },
          ...(image && { border: `1px solid ${theme.vars.palette.divider}` }),
          ...(image?.is_primary && { border: `2px solid ${theme.vars.palette.primary.main}` }),
          ...(dragOver && {
            borderColor: theme.vars.palette.primary.main,
            bgcolor: theme.vars.palette.action.hover,
          }),
        })}
      >
        {image && broken && (
          <>
            <Iconify icon="solar:danger-triangle-bold" width={28} sx={{ color: 'warning.main' }} />
            <Typography variant="caption" sx={{ textAlign: 'center', px: 1 }}>
              Can&apos;t load
              <br />
              click to replace
            </Typography>
          </>
        )}
        {image && !broken && (
          <Box
            component="img"
            alt={label}
            src={mediaUrl(image.url)}
            onError={() => setBrokenUrl(image.url)}
            sx={{ width: 1, height: 1, objectFit: 'cover' }}
          />
        )}
        {!image && (
          <>
            <Iconify icon={icon} width={28} />
            <Typography variant="caption" sx={{ textAlign: 'center', px: 1 }}>
              Click or drop
            </Typography>
          </>
        )}

        {uploading && (
          <Box
            sx={{
              inset: 0,
              position: 'absolute',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'rgba(255,255,255,0.7)',
            }}
          >
            <CircularProgress size={24} />
          </Box>
        )}

        {image?.is_primary && (
          <Box
            sx={{
              top: 6,
              left: 6,
              px: 0.75,
              borderRadius: 0.75,
              position: 'absolute',
              typography: 'caption',
              fontWeight: 'fontWeightBold',
              color: 'primary.contrastText',
              bgcolor: 'primary.main',
            }}
          >
            Main
          </Box>
        )}

        {image && (
          <Box
            onClick={(e) => e.stopPropagation()}
            sx={{
              top: 2,
              right: 2,
              position: 'absolute',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {onRemove && (
              <Tooltip title="Remove">
                <IconButton size="small" onClick={onRemove} sx={slotButtonSx}>
                  <Iconify icon="mingcute:close-line" width={16} />
                </IconButton>
              </Tooltip>
            )}
            {onSetMain && !image.is_primary && (
              <Tooltip title="Make main photo">
                <IconButton size="small" onClick={onSetMain} sx={slotButtonSx}>
                  <Iconify icon="eva:star-outline" width={16} />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        )}

        <input
          ref={inputRef}
          hidden
          type="file"
          accept={UPLOAD_ACCEPT}
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </Box>

      <Typography
        variant="caption"
        component="div"
        noWrap
        sx={{ mt: 0.5, textAlign: 'center', fontWeight: 'fontWeightMedium' }}
      >
        {label}
      </Typography>
    </Box>
  );
}

const slotButtonSx = {
  mb: 0.5,
  width: 26,
  height: 26,
  color: 'common.white',
  bgcolor: 'rgba(0,0,0,0.48)',
  '&:hover': { bgcolor: 'rgba(0,0,0,0.72)' },
} as const;

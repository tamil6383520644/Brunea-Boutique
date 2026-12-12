import type { ApiPreRegisterItem } from 'src/services/pre-register-service';
import type { PublishValue } from 'src/sections/product/product-details-toolbar';

import { useParams } from 'react-router';
import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { RouterLink } from 'src/routes/components';

import { useApiQuery } from 'src/hooks/use-api-query';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { mediaUrl } from 'src/lib/media-url';
import { refName } from 'src/services/item-service';
import { getErrorMessage } from 'src/lib/api-client';
import { DashboardContent } from 'src/layouts/dashboard';
import { collectionService } from 'src/services/collection-service';
import { preRegisterService, getPreRegisterItemState } from 'src/services/pre-register-service';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { ColorPicker } from 'src/components/color-utils';
import { EmptyContent } from 'src/components/empty-content';

import { useFormDialog } from 'src/sections/common';
import { PRODUCT_IMAGE_VIEWS } from 'src/sections/product/variant-images';
import { ProductDetailsSkeleton } from 'src/sections/product/product-skeleton';
import { ProductDetailsToolbar } from 'src/sections/product/product-details-toolbar';
import { ProductDetailsCarousel } from 'src/sections/product/product-details-carousel';

import { PreRegisterItemFormDialog } from '../pre-register-item-form-dialog';

// ----------------------------------------------------------------------

export const PRE_REGISTER_STATE_LABEL = {
  open: { label: 'Open', color: 'success' },
  sold_out: { label: 'Count finished', color: 'error' },
  closed: { label: 'Closed', color: 'warning' },
  hidden: { label: 'Hidden', color: 'default' },
} as const;

/** One pre-register item, laid out like the product details page. */
export function PreRegisterItemDetailsView() {
  const { id = '' } = useParams();
  const {
    data: item,
    loading,
    error,
    reload,
  } = useApiQuery(`pre-register-item:${id}`, () => preRegisterService.getItem(id));

  if (error) {
    return (
      <DashboardContent sx={{ pt: 5 }}>
        <EmptyContent
          filled
          title="Pre-register item not found!"
          description={error}
          action={
            <Button
              component={RouterLink}
              href="/pre-register-items"
              startIcon={<Iconify width={16} icon="eva:arrow-ios-back-fill" />}
              sx={{ mt: 3 }}
            >
              Back to list
            </Button>
          }
          sx={{ py: 10, height: 'auto', flexGrow: 'unset' }}
        />
      </DashboardContent>
    );
  }

  if (loading && !item) {
    return (
      <DashboardContent sx={{ pt: 5 }}>
        <ProductDetailsSkeleton />
      </DashboardContent>
    );
  }

  return item ? <PreRegisterItemDetails item={item} onChanged={reload} /> : null;
}

// ----------------------------------------------------------------------

function PreRegisterItemDetails({
  item,
  onChanged,
}: {
  item: ApiPreRegisterItem;
  onChanged: () => void;
}) {
  const dialog = useFormDialog<ApiPreRegisterItem>();
  const collections = useApiQuery('collections', collectionService.list);

  const [publishing, setPublishing] = useState(false);
  const [color, setColor] = useState(item.variants[0]?.color ?? '');

  // Keep the selected color valid after edits (e.g. a color was renamed or removed).
  useEffect(() => {
    if (!item.variants.some((v) => v.color === color)) setColor(item.variants[0]?.color ?? '');
  }, [item, color]);

  // Selected color's photos (main first, then named views), else the item's plain images.
  const images = useMemo(() => {
    const variant = item.variants.find((v) => v.color === color);
    const views: readonly string[] = PRODUCT_IMAGE_VIEWS;
    const rank = (alt?: string) => (alt && views.includes(alt) ? views.indexOf(alt) : views.length);
    const own = [...(variant?.images ?? [])]
      .sort((a, b) => Number(!!b.is_primary) - Number(!!a.is_primary) || rank(a.alt) - rank(b.alt))
      .map((img) => ({ src: mediaUrl(img.url), alt: img.alt }));
    return own.length ? own : item.images.map((url) => ({ src: mediaUrl(url), alt: undefined }));
  }, [item, color]);

  const handlePublish = async (value: PublishValue) => {
    setPublishing(true);
    try {
      await preRegisterService.updateItem(item._id, { is_active: value === 'active' });
      toast.success(
        value === 'active' ? 'Item is shown on the website' : 'Item hidden from the website'
      );
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  };

  const state = PRE_REGISTER_STATE_LABEL[getPreRegisterItemState(item)];
  const bookedPct = item.total_slots ? (item.booked_count / item.total_slots) * 100 : 0;
  const discountPct =
    item.mrp && item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
  const variant = item.variants.find((v) => v.color === color);

  const renderRow = (label: string, value: React.ReactNode) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
        {label}
      </Typography>
      {value}
    </Box>
  );

  const highlights = [
    {
      title: `${item.booked_count} of ${item.total_slots} reserved`,
      description: `${item.remaining} left · up to ${item.max_per_customer} per customer.`,
      icon: 'solar:users-group-rounded-bold',
    },
    {
      title: item.expected_date ? `Expected ${fDate(item.expected_date)}` : 'No arrival date',
      description: item.closes_at
        ? `Pre-register closes ${fDate(item.closes_at)}.`
        : 'Open until every slot is taken.',
      icon: 'solar:calendar-date-bold',
    },
    {
      title: discountPct ? `${discountPct}% off` : 'Full price',
      description: discountPct
        ? `${fCurrency(item.price)} instead of ${fCurrency(item.mrp)} (GST included).`
        : `${fCurrency(item.price)} (GST included).`,
      icon: 'solar:tag-horizontal-bold-duotone',
    },
  ] as const;

  return (
    <DashboardContent>
      <ProductDetailsToolbar
        backHref="/pre-register-items"
        onEdit={() => dialog.onEdit(item)}
        publish={item.is_active ? 'active' : 'inactive'}
        publishing={publishing}
        onChangePublish={handlePublish}
      />

      <Grid container spacing={{ xs: 3, md: 5, lg: 8 }}>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          {/* Re-mount per color so the carousel starts at the first photo. */}
          <ProductDetailsCarousel key={color} images={images} />
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <Stack spacing={3} sx={{ pt: 3 }}>
            <Stack spacing={2} alignItems="flex-start">
              <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap' }}>
                <Label color={state.color}>{state.label}</Label>
                {discountPct > 0 && <Label color="error">{`${discountPct}% off`}</Label>}
                {item.show_in_banner && item.is_active && (
                  <Label variant="soft" color="info">
                    Home banner
                  </Label>
                )}
              </Box>

              <Box component="span" sx={{ typography: 'overline', color: 'primary.main' }}>
                Pre-register
                {refName(item.collection_id, 'collection_name') &&
                  ` · ${refName(item.collection_id, 'collection_name')}`}
              </Box>

              <Typography variant="h5">{item.title_name}</Typography>

              <Box sx={{ typography: 'h5' }}>
                {discountPct > 0 && (
                  <Box
                    component="span"
                    sx={{ color: 'text.disabled', textDecoration: 'line-through', mr: 0.5 }}
                  >
                    {fCurrency(item.mrp)}
                  </Box>
                )}
                {fCurrency(item.price)}
                <Box
                  component="span"
                  sx={{ ml: 1, typography: 'caption', color: 'text.secondary' }}
                >
                  incl. GST
                </Box>
              </Box>

              {item.description && (
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', whiteSpace: 'pre-line' }}
                >
                  {item.description}
                </Typography>
              )}
            </Stack>

            <Box>
              {renderRow(
                'Pre-register count',
                <Typography variant="body2">
                  <strong>{item.booked_count}</strong> / {item.total_slots} booked
                </Typography>
              )}
              <LinearProgress
                variant="determinate"
                value={bookedPct}
                color={item.remaining === 0 ? 'error' : bookedPct >= 75 ? 'warning' : 'primary'}
                sx={{ mt: 1, height: 6, borderRadius: 1 }}
              />
            </Box>

            <Divider sx={{ borderStyle: 'dashed' }} />

            {renderRow(
              'Color',
              item.variants.length ? (
                <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {variant?.color}
                  </Typography>
                  <ColorPicker
                    options={item.variants.map((v) => v.color_hex || v.color)}
                    value={variant ? variant.color_hex || variant.color : ''}
                    onChange={(value) => {
                      const next = item.variants.find((v) => (v.color_hex || v.color) === value);
                      if (next) setColor(next.color);
                    }}
                    limit={6}
                  />
                </Box>
              ) : (
                <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                  One color
                </Typography>
              )
            )}

            {renderRow(
              'Sizes',
              <Box sx={{ gap: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {item.sizes.length ? (
                  item.sizes.map((s) => <Chip key={s} size="small" variant="soft" label={s} />)
                ) : (
                  <Typography variant="body2" sx={{ color: 'text.disabled' }}>
                    One size
                  </Typography>
                )}
              </Box>
            )}

            <Divider sx={{ borderStyle: 'dashed' }} />

            <Button
              component={RouterLink}
              href={`/pre-registrations?item=${item._id}`}
              variant="outlined"
              startIcon={<Iconify icon="solar:users-group-rounded-bold" />}
            >
              View pre-registrations ({item.booked_count})
            </Button>
          </Stack>
        </Grid>
      </Grid>

      <Card sx={{ my: 10, py: 5 }}>
        <Box
          sx={{
            gap: 5,
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(1, 1fr)', md: 'repeat(3, 1fr)' },
          }}
        >
          {highlights.map((h) => (
            <Box key={h.icon} sx={{ textAlign: 'center', px: 5 }}>
              <Iconify icon={h.icon} width={32} sx={{ color: 'primary.main' }} />
              <Typography variant="subtitle1" sx={{ mb: 1, mt: 2 }}>
                {h.title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {h.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <PreRegisterItemFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={onChanged}
        collections={collections.data ?? []}
      />
    </DashboardContent>
  );
}

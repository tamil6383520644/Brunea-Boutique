import type { ApiItem } from 'src/admin/services/item-service';

import { useParams } from 'react-router';
import { useTabs } from 'minimal-shared/hooks';
import { varAlpha } from 'minimal-shared/utils';
import { useMemo, useState, useEffect } from 'react';

import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/admin/routes/components';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fCurrency } from 'src/admin/utils/format-number';

import { mediaUrl } from 'src/admin/lib/media-url';
import { getErrorMessage } from 'src/admin/lib/api-client';
import { itemService } from 'src/admin/services/item-service';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { materialService } from 'src/admin/services/material-service';
import { categoryService } from 'src/admin/services/category-service';
import { collectionService } from 'src/admin/services/collection-service';

import { toast } from 'src/admin/components/snackbar';
import { Iconify } from 'src/admin/components/iconify';
import { EmptyContent } from 'src/admin/components/empty-content';

import { useFormDialog } from 'src/admin/sections/common';

import { PRODUCT_IMAGE_VIEWS } from '../variant-images';
import { ProductFormDialog } from '../product-form-dialog';
import { ProductDetailsSkeleton } from '../product-skeleton';
import { ProductDetailsReview } from '../product-details-review';
import { totalStock, inventoryType } from '../product-table-row';
import { ProductDetailsSummary } from '../product-details-summary';
import { ProductDetailsToolbar } from '../product-details-toolbar';
import { ProductDetailsCarousel } from '../product-details-carousel';
import { ProductDetailsDescription } from '../product-details-description';

import type { PublishValue } from '../product-details-toolbar';
import type { ProductFormOptions } from '../product-form-dialog';

// ----------------------------------------------------------------------
// Layout from the Minimal kit's product-details-view.

export function ProductDetailsView() {
  const { id = '' } = useParams();
  const {
    data: product,
    loading,
    error,
    reload,
  } = useApiQuery(`product:${id}`, () => itemService.get(id));

  if (error) {
    return (
      <DashboardContent sx={{ pt: 5 }}>
        <EmptyContent
          filled
          title="Product not found!"
          description={error}
          action={
            <Button
              component={RouterLink}
              href="/products"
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

  if (loading && !product) {
    return (
      <DashboardContent sx={{ pt: 5 }}>
        <ProductDetailsSkeleton />
      </DashboardContent>
    );
  }

  return product ? <ProductDetails product={product} onChanged={reload} /> : null;
}

// ----------------------------------------------------------------------

function ProductDetails({ product, onChanged }: { product: ApiItem; onChanged: () => void }) {
  const tabs = useTabs('description');
  const dialog = useFormDialog<ApiItem>();

  const [publishing, setPublishing] = useState(false);
  const [color, setColor] = useState(product.variants[0]?.color ?? '');

  // Keep the selected color valid after edits (e.g. a color was renamed or removed).
  useEffect(() => {
    if (!product.variants.some((v) => v.color === color))
      setColor(product.variants[0]?.color ?? '');
  }, [product, color]);

  // Dropdown data for the edit dialog.
  const categories = useApiQuery('categories', categoryService.list);
  const collections = useApiQuery('collections', collectionService.list);
  const materials = useApiQuery('materials', materialService.list);
  const options: ProductFormOptions = useMemo(
    () => ({
      categories: categories.data ?? [],
      collections: collections.data ?? [],
      materials: materials.data ?? [],
    }),
    [categories.data, collections.data, materials.data]
  );

  // Selected color's photos, named views first (Front, Back, …) like the product form.
  const images = useMemo(() => {
    const variant = product.variants.find((v) => v.color === color);
    const views: readonly string[] = PRODUCT_IMAGE_VIEWS;
    const rank = (alt?: string) => (alt && views.includes(alt) ? views.indexOf(alt) : views.length);
    return [...(variant?.images ?? [])]
      .sort((a, b) => Number(!!b.is_primary) - Number(!!a.is_primary) || rank(a.alt) - rank(b.alt))
      .map((img) => ({ src: mediaUrl(img.url), alt: img.alt }));
  }, [product, color]);

  const handlePublish = async (value: PublishValue) => {
    setPublishing(true);
    try {
      await itemService.setActive(product._id, value === 'active');
      toast.success(
        value === 'active' ? 'Product is visible in the shop' : 'Product hidden from the shop'
      );
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  };

  const stockType = inventoryType(product);
  const highlights = [
    {
      title:
        stockType === 'made to order' ? 'Made to order' : `${totalStock(product)} pieces in stock`,
      description: `Across ${product.variants.length} color${product.variants.length === 1 ? '' : 's'} and ${product.available_sizes.length} size${product.available_sizes.length === 1 ? '' : 's'}.`,
      icon: 'solar:box-minimalistic-bold',
    },
    {
      title: product.ratings_count ? `${product.ratings_average} / 5 rating` : 'No ratings yet',
      description: `${product.ratings_count} approved review${product.ratings_count === 1 ? '' : 's'}.`,
      icon: 'solar:cup-star-bold',
    },
    {
      title: product.is_on_discount ? `${product.discount_percentage}% off` : 'Full price',
      description: product.is_on_discount
        ? `${fCurrency(product.selling_price)} instead of ${fCurrency(product.mrp)} (GST included).`
        : `${fCurrency(product.selling_price)} (GST ${product.tax_rate}% included).`,
      icon: 'solar:tag-horizontal-bold-duotone',
    },
  ] as const;

  return (
    <DashboardContent>
      <ProductDetailsToolbar
        backHref="/products"
        onEdit={() => dialog.onEdit(product)}
        publish={product.is_active ? 'active' : 'inactive'}
        publishing={publishing}
        onChangePublish={handlePublish}
      />

      <Grid container spacing={{ xs: 3, md: 5, lg: 8 }}>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          {/* Re-mount per color so the carousel starts at the first photo. */}
          <ProductDetailsCarousel key={color} images={images} />
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <ProductDetailsSummary product={product} selectedColor={color} onSelectColor={setColor} />
        </Grid>
      </Grid>

      <Box
        sx={{
          gap: 5,
          my: 10,
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(1, 1fr)', md: 'repeat(3, 1fr)' },
        }}
      >
        {highlights.map((item) => (
          <Box key={item.icon} sx={{ textAlign: 'center', px: 5 }}>
            <Iconify icon={item.icon} width={32} sx={{ color: 'primary.main' }} />

            <Typography variant="subtitle1" sx={{ mb: 1, mt: 2 }}>
              {item.title}
            </Typography>

            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {item.description}
            </Typography>
          </Box>
        ))}
      </Box>

      <Card>
        <Tabs
          value={tabs.value}
          onChange={tabs.onChange}
          sx={[
            (theme) => ({
              px: 3,
              boxShadow: `inset 0 -2px 0 0 ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
            }),
          ]}
        >
          {[
            { value: 'description', label: 'Description' },
            { value: 'reviews', label: `Reviews (${product.ratings_count})` },
          ].map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>

        {tabs.value === 'description' && <ProductDetailsDescription product={product} />}

        {tabs.value === 'reviews' && (
          <ProductDetailsReview
            itemId={product._id}
            ratingsAverage={product.ratings_average}
            ratingsCount={product.ratings_count}
            onChanged={onChanged}
          />
        )}
      </Card>

      <ProductFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={onChanged}
        options={options}
      />
    </DashboardContent>
  );
}

import type { IDateRangeFilters } from 'src/admin/types/common';
import type { CrudColumn, ActiveFilter } from 'src/admin/sections/common';
import type { ApiItem, ItemListParams, ItemAvailability } from 'src/admin/services/item-service';

import { useMemo } from 'react';
import { useBoolean, useDebounce, useSetState } from 'minimal-shared/hooks';

import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useRouter } from 'src/admin/routes/hooks';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fCurrency } from 'src/admin/utils/format-number';

import { DashboardContent } from 'src/admin/layouts/dashboard';
import { dateRangeParams } from 'src/admin/services/query-utils';
import { materialService } from 'src/admin/services/material-service';
import { categoryService } from 'src/admin/services/category-service';
import { collectionService } from 'src/admin/services/collection-service';
import { itemService, AVAILABILITY_OPTIONS } from 'src/admin/services/item-service';

import { toast } from 'src/admin/components/snackbar';
import { useTable } from 'src/admin/components/table';
import { FiltersDrawer, FiltersSection } from 'src/admin/components/filters-drawer';

import {
  ALL,
  runBulk,
  CrudTable,
  ListHeader,
  ActionIcon,
  toastError,
  ListToolbar,
  RangeFilter,
  OptionFilter,
  SelectFilter,
  dateRangeChip,
  ActiveFilters,
  useFormDialog,
  DateRangeFilter,
  STATUS_FILTER_OPTIONS,
} from 'src/admin/sections/common';

import { ProductFormDialog } from '../product-form-dialog';
import {
  RenderCellStock,
  RenderCellPrice,
  RenderCellProduct,
  RenderCellCreatedAt,
} from '../product-table-row';

import type { ProductFormOptions } from '../product-form-dialog';

// ----------------------------------------------------------------------

type Filters = IDateRangeFilters & {
  search: string;
  status: string;
  category: string;
  collection: string;
  material: string;
  availability: string;
  onSale: boolean;
  minPrice: string;
  maxPrice: string;
};

const DEFAULT_FILTERS: Filters = {
  search: '',
  status: ALL,
  category: ALL,
  collection: ALL,
  material: ALL,
  availability: ALL,
  onSale: false,
  minPrice: '',
  maxPrice: '',
  startDate: null,
  endDate: null,
};

// Layout from the Minimal kit's product list: Product · Created at · Stock · Price · Action.
const COLUMNS: CrudColumn<ApiItem>[] = [
  {
    id: 'title_name',
    label: 'Product',
    render: (row) => <RenderCellProduct item={row} href={`/products/${row._id}`} />,
  },
  {
    id: 'createdAt',
    label: 'Created at',
    width: 160,
    render: (row) => <RenderCellCreatedAt item={row} />,
  },
  {
    id: 'stock',
    label: 'Stock',
    width: 160,
    // Worked out from per-size stock, so it can't be sorted on the server; filter by Availability.
    sortable: false,
    render: (row) => <RenderCellStock item={row} />,
  },
  {
    id: 'selling_price',
    label: 'Price',
    width: 150,
    render: (row) => <RenderCellPrice item={row} />,
  },
];

export function ProductListView() {
  const router = useRouter();
  const table = useTable({
    defaultOrderBy: 'createdAt',
    defaultOrder: 'desc',
    defaultRowsPerPage: 10,
  });
  const dialog = useFormDialog<ApiItem>();
  const drawer = useBoolean();

  const filters = useSetState<Filters>(DEFAULT_FILTERS);
  const { state: f, setState: setFilters, resetState: resetFilters } = filters;

  // Lookups shared by the filters drawer and the product form.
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

  const search = useDebounce(f.search.trim(), 400);
  const minPrice = useDebounce(f.minPrice, 400);
  const maxPrice = useDebounce(f.maxPrice, 400);

  const params: ItemListParams = {
    page: table.page + 1,
    limit: table.rowsPerPage,
    search: search || undefined,
    sort_by: table.orderBy,
    order: table.order,
    status: f.status === ALL ? undefined : (f.status as 'active' | 'inactive'),
    include_inactive: true,
    category: f.category === ALL ? undefined : f.category,
    collection: f.collection === ALL ? undefined : f.collection,
    material: f.material === ALL ? undefined : f.material,
    availability: f.availability === ALL ? undefined : (f.availability as ItemAvailability),
    on_discount: f.onSale || undefined,
    min_price: minPrice ? Number(minPrice) : undefined,
    max_price: maxPrice ? Number(maxPrice) : undefined,
    ...dateRangeParams(f),
  };

  const { data, loading, error, reload } = useApiQuery(JSON.stringify(params), () =>
    itemService.list(params)
  );

  const rows = data?.data ?? [];
  const total = data?.pagination.total ?? 0;

  const update = (value: Partial<Filters>) => {
    table.onResetPage();
    setFilters(value);
  };

  const withAll = (list: { value: string; label: string }[]) => [
    { value: ALL, label: 'All' },
    ...list,
  ];

  const categoryOptions = withAll(
    options.categories.map((c) => ({ value: c._id, label: c.category_name }))
  );
  const collectionOptions = withAll(
    options.collections.map((c) => ({ value: c._id, label: c.collection_name }))
  );
  const materialOptions = withAll(
    options.materials.map((m) => ({ value: m._id, label: m.material_name }))
  );
  const availabilityOptions = withAll(AVAILABILITY_OPTIONS);

  const labelOf = (list: { value: string; label: string }[], value: string) =>
    list.find((o) => o.value === value)?.label ?? value;

  const chip = (
    label: string,
    value: string,
    reset: Partial<Filters>,
    show: boolean
  ): ActiveFilter[] => (show ? [{ label, value, onRemove: () => update(reset) }] : []);

  const activeFilters: ActiveFilter[] = [
    ...chip('Status:', f.status, { status: ALL }, f.status !== ALL),
    ...chip(
      'Category:',
      labelOf(categoryOptions, f.category),
      { category: ALL },
      f.category !== ALL
    ),
    ...chip(
      'Collection:',
      labelOf(collectionOptions, f.collection),
      { collection: ALL },
      f.collection !== ALL
    ),
    ...chip(
      'Material:',
      labelOf(materialOptions, f.material),
      { material: ALL },
      f.material !== ALL
    ),
    ...chip(
      'Availability:',
      labelOf(availabilityOptions, f.availability),
      { availability: ALL },
      f.availability !== ALL
    ),
    ...chip('Sale:', 'On sale', { onSale: false }, f.onSale),
    ...chip(
      'Price:',
      `${f.minPrice ? fCurrency(Number(f.minPrice)) : '₹0'} – ${f.maxPrice ? fCurrency(Number(f.maxPrice)) : 'any'}`,
      { minPrice: '', maxPrice: '' },
      !!(f.minPrice || f.maxPrice)
    ),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...chip('Keyword:', f.search, { search: '' }, !!f.search),
  ];

  // Everything in the drawer (the search box is outside it).
  const canReset = (Object.keys(DEFAULT_FILTERS) as (keyof Filters)[]).some(
    (key) => key !== 'search' && f[key] !== DEFAULT_FILTERS[key]
  );

  const handleDelete = async (row: ApiItem) => {
    try {
      const res = await itemService.remove(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, itemService.remove);
    reload();
  };

  const lookupsMissing =
    !categories.loading &&
    !materials.loading &&
    (!options.categories.length || !options.materials.length);

  return (
    <DashboardContent>
      <ListHeader heading="Products" createLabel="New product" onCreate={dialog.onCreate} />

      {lookupsMissing && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Add at least one category and one material before creating products.
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(value) => update({ search: value })}
          placeholder="Search product name or description..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={canReset}
            onReset={() => update({ ...DEFAULT_FILTERS, search: f.search })}
          >
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_FILTER_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <SelectFilter
              label="Category"
              value={f.category}
              options={categoryOptions}
              onChange={(category) => update({ category })}
            />
            <SelectFilter
              label="Collection"
              value={f.collection}
              options={collectionOptions}
              onChange={(collection) => update({ collection })}
            />
            <SelectFilter
              label="Material"
              value={f.material}
              options={materialOptions}
              onChange={(material) => update({ material })}
            />
            <OptionFilter
              label="Availability"
              value={f.availability}
              options={availabilityOptions}
              onChange={(availability) => update({ availability })}
            />
            <FiltersSection label="Offers">
              <FormControlLabel
                control={
                  <Switch
                    checked={f.onSale}
                    onChange={(e) => update({ onSale: e.target.checked })}
                  />
                }
                label="On sale only"
              />
            </FiltersSection>
            <RangeFilter
              label="Selling price"
              min={f.minPrice}
              max={f.maxPrice}
              onChange={({ min, max }) =>
                update({
                  ...(min !== undefined && { minPrice: min }),
                  ...(max !== undefined && { maxPrice: max }),
                })
              }
            />
            <DateRangeFilter startDate={f.startDate} endDate={f.endDate} onChange={update} />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters
          filters={activeFilters}
          totalResults={total}
          onReset={() => {
            table.onResetPage();
            resetFilters();
          }}
        />

        <CrudTable
          table={table}
          columns={COLUMNS}
          rows={rows}
          total={total}
          loading={loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.title_name}
          rowActions={(row) => (
            <ActionIcon
              title="View"
              icon="solar:eye-bold"
              onClick={() => router.push(`/products/${row._id}`)}
            />
          )}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Products that appear in orders are deactivated instead of deleted."
          minWidth={880}
        />
      </Card>

      <ProductFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
        options={options}
      />
    </DashboardContent>
  );
}

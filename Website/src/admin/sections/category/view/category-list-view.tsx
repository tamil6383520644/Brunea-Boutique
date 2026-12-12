import type { ApiCategory } from 'src/admin/services/category-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';

import { fDate } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { categoryService } from 'src/admin/services/category-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  runBulk,
  CrudTable,
  ListHeader,
  toastError,
  ListToolbar,
  OptionFilter,
  dateRangeChip,
  ActiveFilters,
  useFormDialog,
  useServerList,
  DateRangeFilter,
  STATUS_FILTER_OPTIONS,
} from 'src/admin/sections/common';

import { CategoryFormDialog } from '../category-form-dialog';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string };

const DEFAULT_FILTERS: Filters = { search: '', status: ALL, startDate: null, endDate: null };

const COLUMNS: CrudColumn<ApiCategory>[] = [
  {
    id: 'category_name',
    label: 'Category',
    render: (row) => (
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <Avatar variant="rounded" src={mediaUrl(row.image)} alt={row.category_name}>
          {row.category_name.charAt(0).toUpperCase()}
        </Avatar>
        {row.category_name}
      </Box>
    ),
  },
  { id: 'slug', label: 'Slug', render: (row) => row.slug },
  {
    id: 'is_active',
    label: 'Status',
    width: 120,
    render: (row) => (
      <Label color={row.is_active ? 'success' : 'default'}>
        {row.is_active ? 'Active' : 'Inactive'}
      </Label>
    ),
  },
  { id: 'createdAt', label: 'Created', width: 160, render: (row) => fDate(row.createdAt) },
];

/** Search, status/date filters, sorting and paging all happen in the backend. */
export function CategoryListView() {
  const dialog = useFormDialog<ApiCategory>();
  const drawer = useBoolean();

  const list = useServerList<ApiCategory, Filters>({
    defaults: DEFAULT_FILTERS,
    fetch: categoryService.page,
    toParams: (f) => ({ status: f.status === ALL ? undefined : f.status }),
    defaultOrderBy: 'category_name',
    defaultOrder: 'asc',
  });
  const { table, filters: f, update, reset, reload } = list;

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiCategory) => {
    try {
      const res = await categoryService.remove(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, categoryService.remove);
    reload();
  };

  return (
    <DashboardContent>
      <ListHeader heading="Categories" createLabel="New category" onCreate={dialog.onCreate} />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search name or slug..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.status !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ status: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_FILTER_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <DateRangeFilter startDate={f.startDate} endDate={f.endDate} onChange={update} />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={COLUMNS}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.category_name}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Categories that still have products cannot be deleted — deactivate them instead."
        />
      </Card>

      <CategoryFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
      />
    </DashboardContent>
  );
}

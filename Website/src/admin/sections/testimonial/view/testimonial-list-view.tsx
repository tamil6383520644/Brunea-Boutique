import type { ApiTestimonial } from 'src/admin/services/testimonial-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Rating from '@mui/material/Rating';
import Typography from '@mui/material/Typography';

import { fDate } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { testimonialService } from 'src/admin/services/testimonial-service';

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
} from 'src/admin/sections/common';

import { TestimonialFormDialog } from '../testimonial-form-dialog';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string };

const DEFAULT_FILTERS: Filters = { search: '', status: ALL, startDate: null, endDate: null };

const STATUS_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'active', label: 'Shown on website' },
  { value: 'hidden', label: 'Hidden' },
];

const COLUMNS: CrudColumn<ApiTestimonial>[] = [
  {
    id: 'customer_name',
    label: 'Customer',
    width: 240,
    render: (row) => (
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <Avatar src={mediaUrl(row.image)} alt={row.customer_name}>
          {row.customer_name.charAt(0).toUpperCase()}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" noWrap>
            {row.customer_name}
          </Typography>
          {row.designation && (
            <Typography variant="caption" component="div" noWrap sx={{ color: 'text.secondary' }}>
              {row.designation}
            </Typography>
          )}
        </Box>
      </Box>
    ),
  },
  {
    id: 'message',
    label: 'Testimonial',
    sortable: false,
    render: (row) => (
      <Typography
        variant="body2"
        sx={{
          display: '-webkit-box',
          overflow: 'hidden',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          maxWidth: 420,
        }}
      >
        {row.message}
      </Typography>
    ),
  },
  {
    id: 'rating',
    label: 'Rating',
    width: 140,
    render: (row) => <Rating value={row.rating} size="small" readOnly />,
  },
  { id: 'sort_order', label: 'Order', width: 90, align: 'center', render: (row) => row.sort_order },
  {
    id: 'is_active',
    label: 'Status',
    width: 120,
    render: (row) => (
      <Label color={row.is_active ? 'success' : 'default'}>
        {row.is_active ? 'Shown' : 'Hidden'}
      </Label>
    ),
  },
  { id: 'createdAt', label: 'Created', width: 130, render: (row) => fDate(row.createdAt) },
];

/** Search, status/date filters, sorting and paging all happen in the backend. */
export function TestimonialListView() {
  const dialog = useFormDialog<ApiTestimonial>();
  const drawer = useBoolean();

  const list = useServerList<ApiTestimonial, Filters>({
    defaults: DEFAULT_FILTERS,
    fetch: testimonialService.list,
    toParams: (f) => ({ is_active: f.status === ALL ? undefined : f.status === 'active' }),
    defaultOrderBy: 'sort_order',
    defaultOrder: 'asc',
  });
  const { table, filters: f, update, reset, reload } = list;

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [
          {
            label: 'Status:',
            value: STATUS_OPTIONS.find((o) => o.value === f.status)?.label ?? f.status,
            onRemove: () => update({ status: ALL }),
          },
        ]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiTestimonial) => {
    try {
      const res = await testimonialService.remove(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, testimonialService.remove);
    reload();
  };

  return (
    <DashboardContent>
      <ListHeader
        heading="Testimonials"
        createLabel="New testimonial"
        onCreate={dialog.onCreate}
      />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search name or text..."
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
              options={STATUS_OPTIONS}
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
          getRowLabel={(row) => row.customer_name}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          minWidth={960}
        />
      </Card>

      <TestimonialFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
      />
    </DashboardContent>
  );
}

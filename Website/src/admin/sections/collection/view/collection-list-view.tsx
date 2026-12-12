import type { ApiCollection } from 'src/admin/services/collection-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';

import { fDate } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { collectionService, getCollectionState } from 'src/admin/services/collection-service';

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

import { CollectionFormDialog } from '../collection-form-dialog';

// ----------------------------------------------------------------------

type Filters = ListFilters & { state: string };

const DEFAULT_FILTERS: Filters = { search: '', state: ALL, startDate: null, endDate: null };

const STATE_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'ended', label: 'Ended' },
  { value: 'inactive', label: 'Inactive' },
];

const STATE_COLOR = {
  live: 'success',
  scheduled: 'info',
  ended: 'warning',
  inactive: 'default',
} as const;

const schedule = (row: ApiCollection) => {
  if (!row.start_date && !row.end_date) return 'Always';
  return `${row.start_date ? fDate(row.start_date) : '…'} – ${row.end_date ? fDate(row.end_date) : '…'}`;
};

const COLUMNS: CrudColumn<ApiCollection>[] = [
  {
    id: 'collection_name',
    label: 'Collection',
    render: (row) => (
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <Avatar variant="rounded" src={mediaUrl(row.banner_image)} alt={row.collection_name}>
          {row.collection_name.charAt(0).toUpperCase()}
        </Avatar>
        {row.collection_name}
      </Box>
    ),
  },
  { id: 'slug', label: 'Slug', render: (row) => row.slug },
  { id: 'start_date', label: 'Schedule', width: 240, render: schedule },
  {
    id: 'state',
    label: 'Status',
    width: 120,
    // Worked out from the dates, so it can't be sorted on the server; use the Status filter.
    sortable: false,
    render: (row) => {
      const state = getCollectionState(row);
      return (
        <Label color={STATE_COLOR[state]} sx={{ textTransform: 'capitalize' }}>
          {state}
        </Label>
      );
    },
  },
  { id: 'createdAt', label: 'Created', width: 140, render: (row) => fDate(row.createdAt) },
];

/** Search, status/date filters, sorting and paging all happen in the backend. */
export function CollectionListView() {
  const dialog = useFormDialog<ApiCollection>();
  const drawer = useBoolean();

  const list = useServerList<ApiCollection, Filters>({
    defaults: DEFAULT_FILTERS,
    fetch: collectionService.page,
    toParams: (f) => ({ state: f.state === ALL ? undefined : f.state }),
    defaultOrderBy: 'collection_name',
    defaultOrder: 'asc',
  });
  const { table, filters: f, update, reset, reload } = list;

  const activeFilters: ActiveFilter[] = [
    ...(f.state !== ALL
      ? [{ label: 'Status:', value: f.state, onRemove: () => update({ state: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiCollection) => {
    try {
      const res = await collectionService.remove(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, collectionService.remove);
    reload();
  };

  return (
    <DashboardContent>
      <ListHeader heading="Collections" createLabel="New collection" onCreate={dialog.onCreate} />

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
            canReset={f.state !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ state: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.state}
              options={STATE_OPTIONS}
              onChange={(state) => update({ state })}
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
          getRowLabel={(row) => row.collection_name}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Products in this collection are kept, just removed from it."
          minWidth={900}
        />
      </Card>

      <CollectionFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
      />
    </DashboardContent>
  );
}

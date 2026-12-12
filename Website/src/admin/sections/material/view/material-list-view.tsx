import type { ApiMaterial } from 'src/admin/services/material-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';

import { fDate } from 'src/admin/utils/format-time';

import { DashboardContent } from 'src/admin/layouts/dashboard';
import { materialService } from 'src/admin/services/material-service';

import { toast } from 'src/admin/components/snackbar';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  runBulk,
  CrudTable,
  ListHeader,
  toastError,
  ListToolbar,
  dateRangeChip,
  ActiveFilters,
  useFormDialog,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

import { MaterialFormDialog } from '../material-form-dialog';

// ----------------------------------------------------------------------

const DEFAULTS: ListFilters = { search: '', startDate: null, endDate: null };

const COLUMNS: CrudColumn<ApiMaterial>[] = [
  { id: 'material_name', label: 'Material', render: (row) => row.material_name },
  { id: 'createdAt', label: 'Created', width: 180, render: (row) => fDate(row.createdAt) },
  { id: 'updatedAt', label: 'Updated', width: 180, render: (row) => fDate(row.updatedAt) },
];

/** Search, date filter, sorting and paging all happen in the backend. */
export function MaterialListView() {
  const dialog = useFormDialog<ApiMaterial>();
  const drawer = useBoolean();

  const list = useServerList<ApiMaterial, ListFilters>({
    defaults: DEFAULTS,
    fetch: materialService.page,
    defaultOrderBy: 'material_name',
    defaultOrder: 'asc',
  });
  const { table, filters: f, update, reset } = list;

  const activeFilters: ActiveFilter[] = [
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiMaterial) => {
    try {
      const res = await materialService.remove(row._id);
      toast.success(res.message);
      list.reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, materialService.remove);
    list.reload();
  };

  return (
    <DashboardContent>
      <ListHeader heading="Materials" createLabel="New material" onCreate={dialog.onCreate} />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search material..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={!!(f.startDate || f.endDate)}
            onReset={() => update({ startDate: null, endDate: null })}
          >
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
          getRowLabel={(row) => row.material_name}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Materials used by products cannot be deleted."
          minWidth={600}
        />
      </Card>

      <MaterialFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={list.reload}
      />
    </DashboardContent>
  );
}

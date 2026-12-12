import type { IDateRangeFilters } from 'src/admin/types/common';
import type { CrudColumn, ActiveFilter } from 'src/admin/sections/common';
import type { ApiUser, UserRole, UserListParams } from 'src/admin/services/user-service';

import { useBoolean, useDebounce, useSetState } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fDate } from 'src/admin/utils/format-time';

import { useAuth } from 'src/admin/auth';
import { userService } from 'src/admin/services/user-service';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { dateRangeParams } from 'src/admin/services/query-utils';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { useTable } from 'src/admin/components/table';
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
  DateRangeFilter,
  STATUS_FILTER_OPTIONS,
} from 'src/admin/sections/common';

import { UserFormDialog } from '../user-form-dialog';

// ----------------------------------------------------------------------

type Filters = IDateRangeFilters & { search: string; role: string; status: string };

const DEFAULT_FILTERS: Filters = {
  search: '',
  role: ALL,
  status: ALL,
  startDate: null,
  endDate: null,
};

const ROLE_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Staff' },
];

const COLUMNS: CrudColumn<ApiUser>[] = [
  {
    id: 'name',
    label: 'Name',
    render: (row) => (
      <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
        <Avatar alt={row.name}>{row.name.charAt(0).toUpperCase()}</Avatar>
        {row.name}
      </Box>
    ),
  },
  { id: 'email', label: 'Email', render: (row) => row.email },
  { id: 'mobile', label: 'Mobile', width: 150, render: (row) => row.mobile },
  {
    id: 'role',
    label: 'Role',
    width: 110,
    render: (row) => (
      <Label color={row.role === 'admin' ? 'info' : 'default'} sx={{ textTransform: 'capitalize' }}>
        {row.role}
      </Label>
    ),
  },
  {
    id: 'status',
    label: 'Status',
    width: 110,
    render: (row) => (
      <Label color={row.status ? 'success' : 'error'}>{row.status ? 'Active' : 'Inactive'}</Label>
    ),
  },
  { id: 'createdAt', label: 'Created', width: 140, render: (row) => fDate(row.createdAt) },
];

export function UserListView() {
  const { user: me, isAdmin } = useAuth();

  const table = useTable({
    defaultOrderBy: 'createdAt',
    defaultOrder: 'desc',
    defaultRowsPerPage: 10,
  });
  const dialog = useFormDialog<ApiUser>();
  const drawer = useBoolean();

  const filters = useSetState<Filters>(DEFAULT_FILTERS);
  const { state: f, setState: setFilters, resetState: resetFilters } = filters;

  const search = useDebounce(f.search.trim(), 400);

  const params: UserListParams = {
    page: table.page + 1,
    limit: table.rowsPerPage,
    search: search || undefined,
    sort_by: table.orderBy,
    order: table.order,
    role: f.role === ALL ? undefined : (f.role as UserRole),
    status: f.status === ALL ? undefined : f.status === 'active',
    ...dateRangeParams(f),
  };

  const { data, loading, error, reload } = useApiQuery(JSON.stringify(params), () =>
    userService.list(params)
  );

  const rows = data?.data ?? [];
  const total = data?.pagination.total ?? 0;

  const update = (value: Partial<Filters>) => {
    table.onResetPage();
    setFilters(value);
  };

  const activeFilters: ActiveFilter[] = [
    ...(f.role !== ALL
      ? [{ label: 'Role:', value: f.role, onRemove: () => update({ role: ALL }) }]
      : []),
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDeactivate = async (row: ApiUser) => {
    try {
      const res = await userService.deactivate(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeactivateSelected = async (ids: string[]) => {
    await runBulk(
      ids.filter((id) => id !== me?._id),
      userService.deactivate,
      'Deactivated'
    );
    reload();
  };

  return (
    <DashboardContent maxWidth="xxl">
      <ListHeader heading="Users" createLabel="New user" onCreate={dialog.onCreate} />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(value) => update({ search: value })}
          placeholder="Search name, email or mobile..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.role !== ALL || f.status !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ role: ALL, status: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Role"
              value={f.role}
              options={ROLE_OPTIONS}
              onChange={(role) => update({ role })}
            />
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_FILTER_OPTIONS}
              onChange={(status) => update({ status })}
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
          getRowLabel={(row) => row.name}
          onEdit={dialog.onEdit}
          actionsVariant="buttons"
          // Only admins get the delete button (the API also rejects non-admins).
          onDelete={isAdmin ? handleDeactivate : undefined}
          onDeleteSelected={isAdmin ? handleDeactivateSelected : undefined}
          deleteLabel="Deactivate"
          deleteHint="Deactivated users cannot sign in. You can re-activate them from Edit. Your own account is skipped."
          canDelete={(row) => row.status && row._id !== me?._id}
          minWidth={900}
        />
      </Card>

      <UserFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
      />
    </DashboardContent>
  );
}

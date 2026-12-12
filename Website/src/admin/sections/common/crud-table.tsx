import type { UseTableReturn, TableHeadCellProps } from 'src/admin/components/table';

import { useState } from 'react';
import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Checkbox from '@mui/material/Checkbox';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/admin/components/iconify';
import { Scrollbar } from 'src/admin/components/scrollbar';
import { ConfirmDialog } from 'src/admin/components/custom-dialog';
import { CustomPopover } from 'src/admin/components/custom-popover';
import {
  TableNoData,
  TableSkeleton,
  TableHeadCustom,
  TableSelectedAction,
  TablePaginationCustom,
} from 'src/admin/components/table';

// ----------------------------------------------------------------------

export type CrudColumn<T> = TableHeadCellProps & {
  render: (row: T) => React.ReactNode;
};

export type CrudTableProps<T> = {
  table: UseTableReturn;
  columns: CrudColumn<T>[];
  /** Rows of the current page only. */
  rows: T[];
  /** Total rows across all pages. */
  total: number;
  loading: boolean;
  getRowId: (row: T) => string;
  /** Shown in the confirm dialog, e.g. the item's name. */
  getRowLabel: (row: T) => string;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => Promise<void>;
  onDeleteSelected?: (ids: string[]) => Promise<void>;
  /** "Delete" by default; e.g. "Deactivate" for users. */
  deleteLabel?: string;
  /** Extra text in the confirm dialog, e.g. what happens to linked data. */
  deleteHint?: string;
  canDelete?: (row: T) => boolean;
  minWidth?: number;
  /** "menu" (default): ⋮ button with a popover. "buttons": an Action column with edit/delete icons. */
  actionsVariant?: 'menu' | 'buttons';
  /** Extra per-row icon buttons, shown first in the Action column (forces the buttons variant). */
  rowActions?: (row: T) => React.ReactNode;
};

type PendingDelete<T> = { type: 'row'; row: T } | { type: 'selected' } | null;

export function CrudTable<T>({
  table,
  columns,
  rows,
  total,
  loading,
  getRowId,
  getRowLabel,
  onEdit,
  onDelete,
  onDeleteSelected,
  deleteLabel = 'Delete',
  deleteHint,
  canDelete,
  minWidth = 800,
  actionsVariant: actionsVariantProp = 'menu',
  rowActions,
}: CrudTableProps<T>) {
  const actionsVariant = rowActions ? 'buttons' : actionsVariantProp;
  const [pending, setPending] = useState<PendingDelete<T>>(null);
  const [deleting, setDeleting] = useState(false);

  const pageIds = rows.map(getRowId);
  const selectable = !!onDeleteSelected;
  const hasActions = !!onEdit || !!onDelete || !!rowActions;

  const headCells: TableHeadCellProps[] = [
    ...columns.map(({ render, ...cell }) => cell),
    ...(hasActions
      ? actionsVariant === 'buttons'
        ? [{ id: 'actions', label: 'Action', align: 'right' as const, width: 120, sortable: false }]
        : [{ id: '', width: 64 }]
      : []),
  ];

  const handleConfirm = async () => {
    if (!pending) return;
    setDeleting(true);
    try {
      if (pending.type === 'row') {
        await onDelete?.(pending.row);
        table.onUpdatePageDeleteRow(rows.length);
      } else {
        await onDeleteSelected?.(table.selected);
        table.onUpdatePageDeleteRows(rows.length, total);
      }
    } catch {
      // The view has already shown the error toast.
    } finally {
      setDeleting(false);
      setPending(null);
    }
  };

  const confirmContent = (
    <>
      {pending?.type === 'row' ? (
        <>
          {deleteLabel} <strong>{getRowLabel(pending.row)}</strong>?
        </>
      ) : (
        <>
          {deleteLabel} <strong>{table.selected.length}</strong> selected records?
        </>
      )}
      {deleteHint && (
        <Box component="span" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
          {deleteHint}
        </Box>
      )}
    </>
  );

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        {selectable && (
          <TableSelectedAction
            dense={table.dense}
            numSelected={table.selected.length}
            rowCount={rows.length}
            onSelectAllRows={(checked) => table.onSelectAllRows(checked, pageIds)}
            action={
              <Tooltip title={deleteLabel}>
                <IconButton
                  aria-label={`${deleteLabel} selected`}
                  color="primary"
                  onClick={() => setPending({ type: 'selected' })}
                >
                  <Iconify icon="solar:trash-bin-trash-bold" />
                </IconButton>
              </Tooltip>
            }
          />
        )}

        <Scrollbar>
          <Table size={table.dense ? 'small' : 'medium'} sx={{ minWidth }}>
            <TableHeadCustom
              order={table.order}
              orderBy={table.orderBy}
              headCells={headCells}
              rowCount={rows.length}
              numSelected={table.selected.length}
              onSort={table.onSort}
              onSelectAllRows={
                selectable ? (checked) => table.onSelectAllRows(checked, pageIds) : undefined
              }
            />

            <TableBody>
              {loading && !rows.length ? (
                // TableSkeleton renders rowCount rows itself (default 0).
                <TableSkeleton
                  rowCount={Math.min(table.rowsPerPage, 5)}
                  cellCount={headCells.length + (selectable ? 1 : 0)}
                  sx={{ height: 72 }}
                />
              ) : (
                rows.map((row) => {
                  const id = getRowId(row);
                  return (
                    <CrudTableRow
                      key={id}
                      row={row}
                      columns={columns}
                      selectable={selectable}
                      selected={table.selected.includes(id)}
                      onSelect={() => table.onSelectRow(id)}
                      onEdit={onEdit ? () => onEdit(row) : undefined}
                      onDelete={onDelete ? () => setPending({ type: 'row', row }) : undefined}
                      deleteDisabled={!!onDelete && !(canDelete?.(row) ?? true)}
                      showActions={hasActions}
                      actionsVariant={actionsVariant}
                      extraActions={rowActions?.(row)}
                      deleteLabel={deleteLabel}
                    />
                  );
                })
              )}

              <TableNoData notFound={!loading && !rows.length} />
            </TableBody>
          </Table>
        </Scrollbar>
      </Box>

      <TablePaginationCustom
        page={table.page}
        dense={table.dense}
        count={total}
        rowsPerPage={table.rowsPerPage}
        rowsPerPageOptions={[5, 10, 25, 50]}
        onPageChange={table.onChangePage}
        onChangeDense={table.onChangeDense}
        onRowsPerPageChange={table.onChangeRowsPerPage}
      />

      <ConfirmDialog
        open={!!pending}
        onClose={() => !deleting && setPending(null)}
        title={deleteLabel}
        content={confirmContent}
        action={
          <Button variant="contained" color="error" loading={deleting} onClick={handleConfirm}>
            {deleteLabel}
          </Button>
        }
      />
    </>
  );
}

// ----------------------------------------------------------------------

type CrudTableRowProps<T> = {
  row: T;
  columns: CrudColumn<T>[];
  selectable: boolean;
  selected: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  deleteDisabled: boolean;
  showActions: boolean;
  actionsVariant: 'menu' | 'buttons';
  extraActions?: React.ReactNode;
  deleteLabel: string;
};

function CrudTableRow<T>({
  row,
  columns,
  selectable,
  selected,
  onSelect,
  onEdit,
  onDelete,
  deleteDisabled,
  showActions,
  actionsVariant,
  extraActions,
  deleteLabel,
}: CrudTableRowProps<T>) {
  const menu = usePopover();

  return (
    <>
      <TableRow hover selected={selected} aria-checked={selected} tabIndex={-1}>
        {selectable && (
          <TableCell padding="checkbox">
            <Checkbox checked={selected} onClick={onSelect} />
          </TableCell>
        )}

        {columns.map((column) => (
          <TableCell key={column.id} align={column.align}>
            {column.render(row)}
          </TableCell>
        ))}

        {showActions && actionsVariant === 'buttons' && (
          <TableCell align="right" sx={{ px: 1, whiteSpace: 'nowrap' }}>
            {extraActions}
            {onEdit && (
              <Tooltip title="Edit">
                <IconButton aria-label="Edit" onClick={onEdit}>
                  <Iconify icon="solar:pen-bold" />
                </IconButton>
              </Tooltip>
            )}
            {onDelete && (
              <Tooltip title={deleteDisabled ? `Cannot ${deleteLabel.toLowerCase()}` : deleteLabel}>
                {/* span keeps the tooltip working while the button is disabled */}
                <span>
                  <IconButton
                    aria-label={deleteLabel}
                    color="error"
                    disabled={deleteDisabled}
                    onClick={onDelete}
                  >
                    <Iconify icon="solar:trash-bin-trash-bold" />
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </TableCell>
        )}

        {showActions && actionsVariant === 'menu' && (
          <TableCell align="right" sx={{ px: 1 }}>
            <IconButton
              aria-label="Actions"
              color={menu.open ? 'inherit' : 'default'}
              onClick={menu.onOpen}
            >
              <Iconify icon="eva:more-vertical-fill" />
            </IconButton>
          </TableCell>
        )}
      </TableRow>

      <CustomPopover
        open={menu.open}
        anchorEl={menu.anchorEl}
        onClose={menu.onClose}
        slotProps={{ arrow: { placement: 'right-top' } }}
      >
        <MenuList>
          {onEdit && (
            <MenuItem
              onClick={() => {
                menu.onClose();
                onEdit();
              }}
            >
              <Iconify icon="solar:pen-bold" />
              Edit
            </MenuItem>
          )}

          {onDelete && !deleteDisabled && (
            <MenuItem
              onClick={() => {
                menu.onClose();
                onDelete();
              }}
              sx={{ color: 'error.main' }}
            >
              <Iconify icon="solar:trash-bin-trash-bold" />
              {deleteLabel}
            </MenuItem>
          )}
        </MenuList>
      </CustomPopover>
    </>
  );
}

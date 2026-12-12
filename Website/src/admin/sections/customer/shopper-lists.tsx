import type { ApiAddress } from 'src/admin/services/customer-service';
import type { ApiCart, ApiWishlistEntry } from 'src/admin/services/shopper-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { fCurrency } from 'src/admin/utils/format-number';
import { fDate, fTime } from 'src/admin/utils/format-time';

import { customerService } from 'src/admin/services/customer-service';
import { itemImage, shopperService } from 'src/admin/services/shopper-service';

import { Label } from 'src/admin/components/label';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  CrudTable,
  ProductCell,
  ListToolbar,
  CustomerCell,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------
// Read-only views of what customers keep in their account. Staff can't change them.

const DEFAULTS: ListFilters = { search: '', startDate: null, endDate: null };

type Props = { customerId?: string };

function DateCell({ value }: { value: string }) {
  return (
    <Box>
      <Typography variant="body2">{fDate(value)}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {fTime(value)}
      </Typography>
    </Box>
  );
}

function DateOnlyFilters({
  f,
  update,
  label,
}: {
  f: ListFilters;
  update: (v: Partial<ListFilters>) => void;
  label: string;
}) {
  const drawer = useBoolean();
  return (
    <FiltersDrawer
      open={drawer.value}
      onOpen={drawer.onTrue}
      onClose={drawer.onFalse}
      canReset={!!(f.startDate || f.endDate)}
      onReset={() => update({ startDate: null, endDate: null })}
    >
      <DateRangeFilter
        label={label}
        startDate={f.startDate}
        endDate={f.endDate}
        onChange={update}
      />
    </FiltersDrawer>
  );
}

// ----------------------------------------------------------------------

export function AddressList({ customerId }: Props) {
  const list = useServerList<ApiAddress, ListFilters>({
    defaults: DEFAULTS,
    fetch: customerService.addresses,
    toParams: () => ({ customer_id: customerId }),
    defaultOrderBy: 'createdAt',
  });
  const { table, filters: f, update, reset } = list;

  const columns: CrudColumn<ApiAddress>[] = [
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            width: 240,
            sortable: false,
            render: (row: ApiAddress) => (
              <CustomerCell
                customer={typeof row.customer_id === 'object' ? row.customer_id : null}
              />
            ),
          },
        ]),
    {
      id: 'label',
      label: 'Label',
      width: 140,
      sortable: false,
      render: (row) => (
        <Stack direction="row" spacing={0.5} alignItems="center">
          <span>{row.label}</span>
          {row.is_default && <Label color="primary">Default</Label>}
        </Stack>
      ),
    },
    {
      id: 'line1',
      label: 'Address',
      sortable: false,
      render: (row) => (
        <Box>
          <Typography variant="body2">
            {[row.line1, row.line2].filter(Boolean).join(', ')}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {row.country}
          </Typography>
        </Box>
      ),
    },
    { id: 'city', label: 'City', width: 140, render: (row) => row.city },
    { id: 'state', label: 'State', width: 140, render: (row) => row.state },
    { id: 'pincode', label: 'Pincode', width: 110, render: (row) => row.pincode },
    { id: 'phone', label: 'Phone', width: 140, sortable: false, render: (row) => row.phone },
  ];

  const activeFilters: ActiveFilter[] = [
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Added:'),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}
      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search city, state, pincode, phone or street..."
        >
          <DateOnlyFilters f={f} update={update} label="Added" />
        </ListToolbar>
        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />
        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.label}
          minWidth={customerId ? 800 : 1100}
        />
      </Card>
    </>
  );
}

// ----------------------------------------------------------------------

export function WishlistList({ customerId }: Props) {
  const list = useServerList<ApiWishlistEntry, ListFilters>({
    defaults: DEFAULTS,
    fetch: shopperService.wishlists,
    toParams: () => ({ customer_id: customerId }),
    defaultOrderBy: 'added_at',
  });
  const { table, filters: f, update, reset } = list;

  const columns: CrudColumn<ApiWishlistEntry>[] = [
    {
      id: 'item',
      label: 'Product',
      sortable: false,
      render: (row) => (
        <ProductCell
          product={row.item_id}
          image={itemImage(row.item_id, row.color)}
          caption={row.color}
        />
      ),
    },
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            sortable: false,
            render: (row: ApiWishlistEntry) => <CustomerCell customer={row.customer_id} />,
          },
        ]),
    {
      id: 'price',
      label: 'Price now',
      width: 130,
      sortable: false,
      render: (row) => (row.item_id ? fCurrency(row.item_id.selling_price) : '—'),
    },
    {
      id: 'availability',
      label: 'In shop',
      width: 140,
      sortable: false,
      render: (row) =>
        !row.item_id || !row.item_id.is_active ? (
          <Label color="default">Unavailable</Label>
        ) : row.item_id.availability === 'out_of_stock' ? (
          <Label color="error">Out of stock</Label>
        ) : (
          <Label color="success">Available</Label>
        ),
    },
    {
      id: 'added_at',
      label: 'Added',
      width: 140,
      render: (row) => <DateCell value={row.added_at} />,
    },
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}
      <Card>
        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
          <DateOnlyFilters f={f} update={update} label="Added" />
        </Box>
        <ActiveFilters
          filters={dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Added:')}
          totalResults={list.total}
          onReset={reset}
        />
        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.item_id?.title_name ?? ''}
          minWidth={customerId ? 700 : 950}
        />
      </Card>
    </>
  );
}

// ----------------------------------------------------------------------

export function CartList({ customerId }: Props) {
  const list = useServerList<ApiCart, ListFilters>({
    defaults: DEFAULTS,
    fetch: shopperService.carts,
    toParams: () => ({ customer_id: customerId }),
    defaultOrderBy: 'updatedAt',
  });
  const { table, filters: f, update, reset } = list;

  const columns: CrudColumn<ApiCart>[] = [
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            width: 240,
            sortable: false,
            render: (row: ApiCart) => <CustomerCell customer={row.customer_id} />,
          },
        ]),
    {
      id: 'items',
      label: 'Items',
      sortable: false,
      render: (row) => (
        <Stack spacing={1.25} sx={{ py: 0.5 }}>
          {row.items.map((line) => (
            <ProductCell
              key={line._id}
              product={line.item_id}
              image={itemImage(line.item_id, line.color)}
              caption={[`${line.qty} × ${fCurrency(line.price_at_add)}`, line.color, line.size]
                .filter(Boolean)
                .join(' · ')}
            />
          ))}
        </Stack>
      ),
    },
    {
      id: 'value',
      label: 'Cart value',
      width: 150,
      sortable: false,
      render: (row) => (
        <Box>
          <Typography variant="subtitle2">{fCurrency(row.value)}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {row.items_count} piece{row.items_count === 1 ? '' : 's'}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'coupon',
      label: 'Coupon',
      width: 130,
      sortable: false,
      render: (row) =>
        row.applied_coupon_code ? <Label color="info">{row.applied_coupon_code}</Label> : '—',
    },
    {
      id: 'updatedAt',
      label: 'Last active',
      width: 140,
      render: (row) => <DateCell value={row.updatedAt} />,
    },
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}
      <Card>
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary', flexGrow: 1 }}>
            Carts that still have items. Prices shown are what the customer saw when adding.
          </Typography>
          <DateOnlyFilters f={f} update={update} label="Last active" />
        </Box>
        <ActiveFilters
          filters={dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Active:')}
          totalResults={list.total}
          onReset={reset}
        />
        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.customer_id?.customer_name ?? ''}
          minWidth={customerId ? 700 : 1000}
        />
      </Card>
    </>
  );
}

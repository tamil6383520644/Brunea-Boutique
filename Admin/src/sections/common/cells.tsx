import type { IconButtonProps } from '@mui/material/IconButton';
import type { IconifyName } from 'src/components/iconify/register-icons';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { RouterLink } from 'src/routes/components';

import { mediaUrl } from 'src/lib/media-url';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

type CustomerLike =
  | { _id: string; customer_name: string; customer_email?: string }
  | null
  | undefined;

/** Avatar + name (links to the customer) + email. */
export function CustomerCell({ customer }: { customer: CustomerLike }) {
  if (!customer) {
    return (
      <Typography variant="body2" sx={{ color: 'text.disabled' }}>
        Deleted customer
      </Typography>
    );
  }
  return (
    <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center', minWidth: 0 }}>
      <Avatar sx={{ width: 36, height: 36 }}>
        {customer.customer_name.charAt(0).toUpperCase()}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Link
          component={RouterLink}
          href={`/customers/${customer._id}`}
          variant="subtitle2"
          color="inherit"
          noWrap
          sx={{ display: 'block' }}
        >
          {customer.customer_name}
        </Link>
        {customer.customer_email && (
          <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap component="div">
            {customer.customer_email}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------

type ProductLike = { _id: string; title_name: string } | null | undefined;

/** Thumbnail + product title + optional caption (e.g. "Red · M"). */
export function ProductCell({
  product,
  image,
  caption,
  href,
}: {
  product: ProductLike;
  image?: string;
  caption?: string;
  /** Makes the name a link (e.g. to the item's page). */
  href?: string;
}) {
  return (
    <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center', minWidth: 0 }}>
      <Avatar variant="rounded" src={mediaUrl(image)} sx={{ width: 44, height: 44 }}>
        <Iconify icon="solar:gallery-wide-bold" width={18} />
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2" noWrap sx={{ ...(!product && { color: 'text.disabled' }) }}>
          {product && href ? (
            <Link component={RouterLink} href={href} color="inherit">
              {product.title_name}
            </Link>
          ) : (
            (product?.title_name ?? 'Deleted product')
          )}
        </Typography>
        {caption && (
          <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap component="div">
            {caption}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------

/** Order number linking to the order page. */
export function OrderLink({
  order,
}: {
  order: { _id: string; order_number: string } | null | undefined;
}) {
  if (!order) return <>—</>;
  return (
    <Link
      component={RouterLink}
      href={`/orders/${order._id}`}
      variant="subtitle2"
      color="primary"
      noWrap
    >
      {order.order_number}
    </Link>
  );
}

// ----------------------------------------------------------------------

type ActionIconProps = Omit<IconButtonProps, 'children'> & { title: string; icon: IconifyName };

/** Icon button with a tooltip, for table Action columns. */
export function ActionIcon({ title, icon, disabled, ...other }: ActionIconProps) {
  return (
    <Tooltip title={title}>
      <span>
        <IconButton aria-label={title} disabled={disabled} {...other}>
          <Iconify icon={icon} />
        </IconButton>
      </span>
    </Tooltip>
  );
}

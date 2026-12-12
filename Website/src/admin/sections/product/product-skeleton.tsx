import type { GridProps } from '@mui/material/Grid';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Skeleton from '@mui/material/Skeleton';

// ----------------------------------------------------------------------
// From the Minimal kit's product-skeleton (details page placeholder).

export function ProductDetailsSkeleton({ ...other }: GridProps) {
  return (
    <Grid container spacing={8} {...other}>
      <Grid size={{ xs: 12, md: 6, lg: 7 }}>
        <Skeleton sx={{ pt: '100%' }} />
      </Grid>

      <Grid size={{ xs: 12, md: 6, lg: 5 }}>
        <Stack spacing={3}>
          <Skeleton sx={{ height: 16, width: 48 }} />
          <Skeleton sx={{ height: 16, width: 80 }} />
          <Skeleton sx={{ height: 16, width: 0.5 }} />
          <Skeleton sx={{ height: 16, width: 0.75 }} />
          <Skeleton sx={{ height: 120 }} />
        </Stack>
      </Grid>

      <Grid size={12}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {Array.from({ length: 3 }, (_, index) => (
            <Box
              key={index}
              sx={{
                gap: 2,
                width: 1,
                display: 'flex',
                alignItems: 'center',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <Skeleton variant="circular" sx={{ width: 80, height: 80 }} />
              <Skeleton sx={{ height: 16, width: 160 }} />
              <Skeleton sx={{ height: 16, width: 80 }} />
            </Box>
          ))}
        </Box>
      </Grid>
    </Grid>
  );
}

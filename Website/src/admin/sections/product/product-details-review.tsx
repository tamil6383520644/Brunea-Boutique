import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Rating from '@mui/material/Rating';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fShortenNumber } from 'src/admin/utils/format-number';

import { reviewService } from 'src/admin/services/review-service';

import { ReviewList } from 'src/admin/sections/review/review-list';

// ----------------------------------------------------------------------
// Adapted from the Minimal kit's product-details-review: average + star breakdown on top
// (approved reviews, as the shop shows them), then the moderation list for this product.

type Props = {
  itemId: string;
  ratingsAverage: number;
  ratingsCount: number;
  /** Ratings change when reviews are approved/rejected/deleted. */
  onChanged: () => void;
};

export function ProductDetailsReview({ itemId, ratingsAverage, ratingsCount, onChanged }: Props) {
  const summary = useApiQuery(`review-summary:${itemId}:${ratingsCount}:${ratingsAverage}`, () =>
    reviewService.itemSummary(itemId)
  );

  const breakdown = summary.data?.rating_breakdown;
  const total = breakdown ? Object.values(breakdown).reduce((a, b) => a + b, 0) : 0;

  const renderSummary = () => (
    <Stack spacing={1} sx={{ py: 5, alignItems: 'center', justifyContent: 'center' }}>
      <Typography variant="subtitle2">Average rating</Typography>

      <Typography variant="h2">
        {ratingsAverage || 0}
        /5
      </Typography>

      <Rating readOnly value={ratingsAverage} precision={0.1} />

      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        ({fShortenNumber(ratingsCount) || 0} approved reviews)
      </Typography>
    </Stack>
  );

  const renderProgress = () => (
    <Stack
      spacing={1.5}
      sx={(theme) => ({
        py: 5,
        px: { xs: 3, md: 5 },
        borderLeft: { md: `dashed 1px ${theme.vars.palette.divider}` },
      })}
    >
      {(['5', '4', '3', '2', '1'] as const).map((star) => {
        const count = breakdown?.[star] ?? 0;
        return (
          <Box key={star} sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="subtitle2" component="span" sx={{ width: 42 }}>
              {star} Star
            </Typography>

            <LinearProgress
              color="inherit"
              variant="determinate"
              value={total ? (count / total) * 100 : 0}
              sx={{ mx: 2, flexGrow: 1 }}
            />

            <Typography
              variant="body2"
              component="span"
              sx={{ minWidth: 48, color: 'text.secondary' }}
            >
              {fShortenNumber(count) || 0}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );

  return (
    <>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(1, 1fr)', md: '1fr 2fr' } }}>
        {renderSummary()}
        {renderProgress()}
      </Box>

      <Divider sx={{ borderStyle: 'dashed' }} />

      <Box sx={{ p: { xs: 0, md: 2 } }}>
        <ReviewList itemId={itemId} onChanged={onChanged} />
      </Box>
    </>
  );
}

import * as z from 'zod';

// ----------------------------------------------------------------------

// The kit's number fields emit '' / numeric strings while typing and numbers on blur.
const toNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

/** Required number ≥ min. */
export const zNumber = (label: string, { min = 0, int = false } = {}) =>
  z.preprocess(
    toNumber,
    (int
      ? z.number({ error: `${label} is required` }).int(`${label} must be a whole number`)
      : z.number({ error: `${label} is required` })
    ).min(min, `${label} must be at least ${min}`)
  );

/** Optional number ≥ min; empty input becomes undefined. */
export const zOptionalNumber = (label: string, { min = 0, int = false } = {}) =>
  z.preprocess(
    toNumber,
    (int ? z.number().int(`${label} must be a whole number`) : z.number())
      .min(min, `${label} must be at least ${min}`)
      .optional()
  );

/** Optional date stored as an ISO string by the kit's RHF date pickers. */
export const zOptionalDate = z.string().nullable();

/** Optional image/link: empty, a site path like "/uploads/…", or a full https:// URL. */
export const zOptionalUrl = z.union([
  z.literal(''),
  z.string().regex(/^\/(?!\/)\S*$/, 'Enter a valid path'),
  z.url('Upload an image, or enter a web URL (https://...)'),
]);

/** Lowercase slug; empty lets the backend generate it from the name. */
export const zOptionalSlug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$|^$/, 'Use lowercase letters, numbers and dashes');

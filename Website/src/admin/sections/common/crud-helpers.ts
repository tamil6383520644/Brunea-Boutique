import { getErrorMessage } from 'src/admin/lib/api-client';

import { toast } from 'src/admin/components/snackbar';

// ----------------------------------------------------------------------

/** Runs one delete per id and toasts a summary (the backend has no bulk endpoints). */
export async function runBulk(
  ids: string[],
  action: (id: string) => Promise<unknown>,
  verb = 'Deleted'
) {
  const results = await Promise.allSettled(ids.map((id) => action(id)));
  const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
  const done = results.length - failed.length;

  if (done) toast.success(`${verb} ${done} of ${results.length}`);
  if (failed.length) toast.error(`${failed.length} failed: ${getErrorMessage(failed[0].reason)}`);
}

/** Toast the API error and re-throw so callers (e.g. the confirm dialog) stop. */
export function toastError(error: unknown): never {
  toast.error(getErrorMessage(error));
  throw error;
}

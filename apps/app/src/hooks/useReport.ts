import type { ReportBody } from '@consensus/shared';
import { useMutation } from '@tanstack/react-query';
import { report } from '../api/trust';

export function useReport() {
  return useMutation({ mutationFn: (body: ReportBody) => report(body) });
}

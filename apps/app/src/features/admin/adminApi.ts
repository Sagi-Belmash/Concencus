import type { AdminActionBody, AdminActionsPage, AdminReportsPage, ReportStatus } from '@consensus/shared';
import { api } from '../../api/client';

/** Admin calls always hit the real API: there are no admin mocks. */
export function getReportQueue(status: ReportStatus, cursor: string | undefined): Promise<AdminReportsPage> {
  return api('GET', '/admin/reports', { query: { status, cursor } });
}

export function getAdminActions(cursor: string | undefined): Promise<AdminActionsPage> {
  return api('GET', '/admin/actions', { query: { cursor } });
}

export function postAdminAction(body: AdminActionBody): Promise<{ id: string }> {
  return api('POST', '/admin/actions', { body });
}

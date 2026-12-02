import axios from 'axios';

export type ReportStatus = 'PENDING' | 'REVIEWING' | 'RESOLVED';
export type ReportDecision = 'DISMISSED' | 'WARNING' | 'SUSPENDED' | 'BANNED';

export interface AdminReport {
  id: number;
  reporterCompanyName: string;
  targetCompanyName: string;
  reason: string;
  description: string;
  roomId: number;
  createdAt: string;
  status: ReportStatus;
  decision: ReportDecision | null;
  reviewStartedAt: string | null;
  resolutionMemo: string | null;
  resolvedAt: string | null;
}

export interface ReportChatMessage {
  id: number;
  senderCompanyName: string;
  content: string;
  createdAt: string;
}

export interface AdminReportDetail extends AdminReport {
  messages: ReportChatMessage[];
}

export interface ResolveReportRequest {
  decision: ReportDecision;
  memo: string;
}

async function csrfHeaders() {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function getAdminReports(): Promise<AdminReport[]> {
  const { data } = await axios.get<AdminReport[]>('/api/admin/reports', {
    withCredentials: true,
  });
  return data;
}

export async function getAdminReport(id: number): Promise<AdminReportDetail> {
  const { data } = await axios.get<AdminReportDetail>(
    `/api/admin/reports/${id}`,
    { withCredentials: true },
  );
  return data;
}

export async function resolveAdminReport(
  id: number,
  request: ResolveReportRequest,
): Promise<AdminReportDetail> {
  const { data } = await axios.post<AdminReportDetail>(
    `/api/admin/reports/${id}/resolution`,
    request,
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

import axios from "axios";

export type ReportStatus = "PENDING" | "REVIEWING" | "RESOLVED";
export type ReportDecision = "DISMISSED" | "WARNING" | "SUSPENDED" | "BANNED";
export type ReportReason =
  "FRAUD" | "SPAM" | "ABUSE" | "IMPERSONATION" | "OTHER";
export type ReportAiLabel = "FRAUD" | "SPAM" | "ABUSE" | "IMPERSONATION";
export type ReportViolationType =
  | "REPEATED_MESSAGES"
  | "ADVERTISING_SPAM"
  | "INSULT"
  | "SERIOUS_THREAT"
  | "COMPANY_IMPERSONATION"
  | "TRADE_FRAUD";

export interface CreateReportRequest {
  reason: ReportReason;
  description: string;
  targetMessageId?: number;
}

export interface ConfirmReportIncidentResult {
  incidentPoints: number;
  restriction: "NONE" | "NEGOTIATION" | "TRADE_AND_CHAT";
  duration: string | number;
  permanentReviewRequired: boolean;
}

export interface AdminReportDetail extends AdminReport {
  messages: ReportChatMessage[];
  aiAnalysis: ReportAiAnalysis | null;
}

export interface ResolveReportRequest {
  decision: ReportDecision;
  memo: string;
}

export interface AdminReport {
  id: number;
  reporterCompanyName: string;
  targetCompanyName: string;
  reason: ReportReason;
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

export interface ReportAiAnalysis {
  status: "PENDING" | "READY" | "FAILED" | "SKIPPED";
  outcome: "DETECTED" | "NONE" | "UNCERTAIN" | null;
  labelScores: Partial<Record<ReportAiLabel, number>>;
  ollamaResult?: {
    verdict: "DETECTED" | "SPAM" | "NONE" | "UNCERTAIN";
    evidenceMessageIds: number[];
    findings: { type: ReportViolationType; evidenceMessageIds: number[] }[];
  } | null;
  modelVersion: string | null;
  analyzedAt: string | null;
}

export async function getReportContextRequirement(roomId: number) {
  const { data } = await axios.get<{ requiresTarget: boolean }>(
    `/api/negotiations/${roomId}/reports/context-requirement`,
    { withCredentials: true },
  );
  return data;
}

async function csrfHeaders() {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>("/api/auth/csrf", { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function submitReport(
  roomId: number,
  request: CreateReportRequest,
): Promise<number> {
  const { data } = await axios.post<number>(
    `/api/negotiations/${roomId}/reports`,
    request,
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

export async function getAdminReports(): Promise<AdminReport[]> {
  const { data } = await axios.get<AdminReport[]>("/api/admin/reports", {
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

export async function startAdminReportReview(
  id: number,
): Promise<AdminReportDetail> {
  const { data } = await axios.post<AdminReportDetail>(
    `/api/admin/reports/${id}/review`,
    {},
    { withCredentials: true, headers: await csrfHeaders() },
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

export async function confirmReportIncident(
  id: number,
  confirmedTypes: ReportViolationType[],
): Promise<ConfirmReportIncidentResult | null> {
  const response = await axios.post<ConfirmReportIncidentResult>(
    `/api/admin/reports/${id}/confirm-incident`,
    { confirmedTypes },
    { withCredentials: true, headers: await csrfHeaders() },
  );

  return response.status === 204 ? null : response.data;
}

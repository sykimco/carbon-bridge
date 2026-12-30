import axios from 'axios';
import type { ReportViolationType } from '../reports/reportApi';

export type CorrectedViolationType = Exclude<ReportViolationType, 'REPEATED_MESSAGES'>;

export interface AdminAppeal {
  id: number;
  restrictionId: number;
  companyName: string;
  reason: string;
  status: 'PENDING' | 'RESOLVED';
  decision: 'UPHELD' | 'CHANGED' | 'OVERTURNED' | null;
  reviewNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  violationType: ReportViolationType;
  points: number;
  endsAt: string;
  restrictionType: 'NEGOTIATION' | 'TRADE_AND_CHAT';
  /** 점수를 부과한 신고. 예전 점수에는 없다. */
  reportId: number | null;
  /** reportId가 있을 때만 뜻이 있다. */
  judgedByAi: boolean;
}

export type AppealReviewRequest =
  | { action: 'uphold' | 'overturn'; note: string }
  | { action: 'change'; note: string; correctedType: CorrectedViolationType };

const basePath = '/api/admin/moderation/appeals';

export async function getAdminAppeals(): Promise<AdminAppeal[]> {
  const { data } = await axios.get<AdminAppeal[]>(basePath, { withCredentials: true });
  return data;
}

export async function reviewAdminAppeal(id: number, request: AppealReviewRequest) {
  const { data: csrf } = await axios.get<{ token: string; headerName: string }>('/api/auth/csrf', {
    withCredentials: true,
  });
  const { action, ...body } = request;

  await axios.post(`${basePath}/${id}/${action}`, body, {
    withCredentials: true,
    headers: { [csrf.headerName]: csrf.token },
  });
}

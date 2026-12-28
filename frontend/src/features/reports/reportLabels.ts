import type { ReportDecision, ReportReason, ReportStatus } from './reportApi';

export const reportReasonLabel: Record<ReportReason, string> = {
  FRAUD: '허위 매물 또는 사기 의심',
  SPAM: '광고·스팸',
  ABUSE: '욕설·협박·괴롭힘',
  IMPERSONATION: '기업 사칭',
  OTHER: '기타',
};

export const reportStatusLabel: Record<ReportStatus, string> = {
  PENDING: '검토 대기',
  REVIEWING: '검토 중',
  RESOLVED: '처리 완료',
};

export const reportDecisionLabel: Record<ReportDecision, string> = {
  DISMISSED: '기각',
  WARNING: '경고',
  SUSPENDED: '계정 정지',
  BANNED: '영구 정지',
};

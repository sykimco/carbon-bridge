import type { AdminReport } from '../../features/reports/reportApi';
import { reportDecisionLabel } from '../../features/reports/reportLabels';

import { restrictionLabel } from './appealLabels';

/** 신고 처리 결과. 이의제기에서 취소한 점수와 제한은 뺀다. */
export function reportResult(report: AdminReport) {
  const active = report.penalties.filter((penalty) => !penalty.voidedAt);
  const canceled = report.penalties.length > 0 && active.length === 0;
  const type = active.find(
    (penalty) => !penalty.revokedAt && penalty.restrictionType,
  )?.restrictionType;
  const points = active.reduce((sum, penalty) => sum + penalty.points, 0);

  const decision = () => {
    if (canceled) return '판정 취소';
    // AI는 계정을 정지하지 않고 기간을 정해 이용만 제한한다.
    if (report.resolvedByAi && report.decision === 'SUSPENDED') return '이용 제한';
    return report.decision ? reportDecisionLabel[report.decision] : '';
  };

  return {
    decision: decision(),
    restriction: type ? restrictionLabel[type] : null,
    points,
    canceled,
  };
}

/** 목록에 한 줄로 쓰는 처리 결과 */
export function reportResultText(report: AdminReport) {
  const { decision, restriction, points } = reportResult(report);
  return (restriction ?? decision) + (points > 0 ? `, ${points}점` : '');
}

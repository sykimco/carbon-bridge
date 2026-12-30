import type { ReportViolationType } from '../../../features/reports/reportApi';
import { useAdminReport } from '../../../features/reports/reportQueries';

import styles from './AppealReviewPanel.module.css';

/** 원래 신고에서 AI가 근거로 고른 메시지. 관리자도 이 근거를 보고 위반을 확정한다. */
export function AppealEvidence({
  reportId,
  violationType,
}: {
  reportId: number;
  violationType: ReportViolationType;
}) {
  const { data: report, isPending, isError } = useAdminReport(reportId);

  const content = () => {
    if (isPending) return <p>불러오는 중...</p>;
    if (isError) return <p role="alert">근거를 불러오지 못했습니다.</p>;

    const findings = report.aiAnalysis?.ollamaResult?.findings ?? [];
    // 재심에서 유형을 바꿨으면 같은 유형이 없으므로 모든 근거를 보여준다.
    const sameType = findings.filter((finding) => finding.type === violationType);
    const ids = new Set(
      (sameType.length > 0 ? sameType : findings).flatMap((finding) => finding.evidenceMessageIds),
    );
    const messages = report.messages.filter((message) => ids.has(message.id));
    if (messages.length === 0) return <p>저장된 근거 메시지가 없습니다.</p>;

    return (
      <ul className={styles.evidence}>
        {messages.map((message) => (
          <li key={message.id}>{message.content}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className={styles.section}>
      <h3>AI가 본 근거</h3>
      {content()}
    </div>
  );
}

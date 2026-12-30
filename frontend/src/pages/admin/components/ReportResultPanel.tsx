import { useState, type ReactNode } from 'react';

import type { AdminReport } from '../../../features/reports/reportApi';
import { formatUtcDate } from '../../../shared/utcTime';
import { reportResult } from '../reportResult';

import { Facts } from './AdminDetail';
import { CancelAiDecisionDialog } from './CancelAiDecisionDialog';

import detail from '../AdminDetail.module.css';
import styles from './ReportResultPanel.module.css';

/** 처리가 끝난 신고의 결과 */
export function ReportResultPanel({ report }: { report: AdminReport }) {
  const [canceling, setCanceling] = useState(false);
  const { decision, restriction, points, canceled } = reportResult(report);
  const rows: [string, ReactNode][] = [['처리', restriction ?? decision]];
  if (points > 0) rows.push(['부과 점수', `${points}점`]);
  rows.push(['처리한 쪽', report.resolvedByAi ? 'AI' : '관리자']);
  if (report.resolvedAt) rows.push(['처리일', formatUtcDate(report.resolvedAt)]);

  return (
    <>
      <section className={`u-box ${detail.card} ${detail.panel}`} aria-label="처리 결과">
        <h2>처리 결과</h2>
        <div className={styles.facts}>
          <Facts rows={rows} />
        </div>
        {report.resolutionMemo && <p className={styles.memo}>{report.resolutionMemo}</p>}
        {report.resolvedByAi && !canceled && (
          <button type="button" onClick={() => setCanceling(true)}>
            판정 취소
          </button>
        )}
      </section>
      {canceling && <CancelAiDecisionDialog report={report} onClose={() => setCanceling(false)} />}
    </>
  );
}

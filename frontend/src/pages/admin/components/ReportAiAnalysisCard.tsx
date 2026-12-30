import type { ReactNode } from "react";

import {
  aiVerdict,
  evidenceMessageIds,
} from "../../../features/reports/reportAi";
import type { AdminReport } from "../../../features/reports/reportApi";
import { formatUtcDate } from "../../../shared/utcTime";

import { Facts } from "./AdminDetail";

import detail from "../AdminDetail.module.css";
import styles from "./ReportAiAnalysisCard.module.css";

export function ReportAiAnalysisCard({ report }: { report: AdminReport }) {
  const { label, violation } = aiVerdict(report);
  const evidenceCount = evidenceMessageIds(report).size;
  const { analyzedAt, modelVersion } = report.aiAnalysis ?? {};
  const rows: [string, ReactNode][] = [];
  if (analyzedAt) rows.push(["조사 완료", formatUtcDate(analyzedAt, true)]);
  if (modelVersion) rows.push(["모델", modelVersion]);

  return (
    <section
      className={`u-box ${detail.card} ${detail.panel}`}
      aria-label="AI 판단"
    >
      <h2>AI 판단</h2>
      <div className={styles.verdict} role="status">
        <strong className={violation ? detail.danger : undefined}>
          {label}
        </strong>
        {evidenceCount > 0 && <span>근거 메시지 {evidenceCount}개</span>}
      </div>
      {rows.length > 0 && (
        <div className={styles.facts}>
          <Facts rows={rows} />
        </div>
      )}
    </section>
  );
}

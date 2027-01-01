import { CircleAlert, CircleCheck, CircleMinus, type LucideIcon } from 'lucide-react';

import { aiState } from '../../../features/reports/reportAi';
import type { AdminReport, AiStatus } from '../../../features/reports/reportApi';
import { useAiStatus } from '../../../features/reports/reportQueries';
import { timeAgo } from '../../../shared/utcTime';

import styles from './AiStatusBar.module.css';

const states: Record<AiStatus['state'], { label: string; icon: LucideIcon; className: string }> = {
  READY: { label: 'AI 정상 작동', icon: CircleCheck, className: styles.ready },
  DOWN: { label: 'AI 응답 없음', icon: CircleAlert, className: styles.down },
  OFF: { label: 'AI 꺼짐', icon: CircleMinus, className: styles.off },
};

export function AiStatusBar({ reports }: { reports: AdminReport[] }) {
  const { data: status, isError } = useAiStatus();
  const investigating = reports.filter((report) => aiState(report) === 'investigating').length;
  const lastAnalyzedAt = reports
    .flatMap((report) => report.aiAnalysis?.analyzedAt ?? [])
    .sort()
    .at(-1);

  const state = status && states[status.state];
  const Icon = state?.icon;

  return (
    <section className={styles.bar} aria-label="AI 상태">
      {state && Icon ? (
        <strong className={state.className}>
          <Icon size={18} aria-hidden="true" />
          {state.label}
        </strong>
      ) : (
        <strong className={styles.off}>{isError ? 'AI 상태 확인 실패' : 'AI 상태 확인 중'}</strong>
      )}
      {status && (
        <span>
          자동 처리 <b>{status.automaticResolution ? '켜짐' : '꺼짐'}</b>
        </span>
      )}
      <span>
        조사 중 <b>{investigating}건</b>
      </span>
      <span>
        마지막 조사 <b>{lastAnalyzedAt ? timeAgo(lastAnalyzedAt) : '없음'}</b>
      </span>
    </section>
  );
}

import type { CSSProperties } from 'react';

import type { VerdictCount } from '../../../features/reports/aiSummary';

import { StatusCard, StatusEmpty } from './StatusCard';

import styles from './AiVerdictChart.module.css';

export function AiVerdictChart({ verdicts }: { verdicts: VerdictCount[] }) {
  const max = Math.max(...verdicts.map((verdict) => verdict.count));

  return (
    <StatusCard title="AI 조사 결과(건)">
      {verdicts.length === 0 ? (
        <StatusEmpty>최근 7일 동안 조사한 신고가 없습니다.</StatusEmpty>
      ) : (
        <dl className={styles.list}>
          {verdicts.map(({ label, count, failed }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <i
                  className={failed ? styles.failed : undefined}
                  style={{ '--ratio': count / max } as CSSProperties}
                  aria-hidden="true"
                />
                {count}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </StatusCard>
  );
}

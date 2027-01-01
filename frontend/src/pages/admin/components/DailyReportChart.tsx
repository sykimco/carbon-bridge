import type { DailyCount } from '../../../features/reports/aiSummary';

import { StatusCard, StatusEmpty } from './StatusCard';

import styles from './DailyReportChart.module.css';

/** 아래에서 위로 쌓는 순서 */
const parts = [
  { key: 'ai', label: 'AI 처리' },
  { key: 'admin', label: '관리자 확인' },
  { key: 'failed', label: '조사 실패' },
] as const;

const totalOf = (day: DailyCount) => day.ai + day.admin + day.failed;

/** 가운데 눈금도 정수가 되도록 짝수로 올린다. */
function axisTop(max: number) {
  for (let unit = 1; ; unit *= 10) {
    const top = [2, 4, 6, 10].find((step) => step * unit >= max);
    if (top) return top * unit;
  }
}

export function DailyReportChart({ days }: { days: DailyCount[] }) {
  const max = Math.max(...days.map(totalOf));
  const top = axisTop(max);

  return (
    <StatusCard
      title="날짜별 조사한 신고(건)"
      aside={
        <ul className={styles.legend}>
          {parts.map((part) => (
            <li key={part.key} className={styles[part.key]}>
              {part.label}
            </li>
          ))}
        </ul>
      }
    >
      {max === 0 ? (
        <StatusEmpty>최근 7일 동안 조사한 신고가 없습니다.</StatusEmpty>
      ) : (
        <div className={styles.chart}>
          {[top, top / 2, 0].map((value) => (
            <span key={value} className={styles.tick} style={{ bottom: `${(value / top) * 100}%` }}>
              {value}
            </span>
          ))}
          <ol>
            {days.map((day) => {
              const date = `${day.date.getDate()}일`;
              const counts = parts
                .filter((part) => day[part.key] > 0)
                .map((part) => `${part.label} ${day[part.key]}건`);
              return (
                <li key={day.date.getTime()} title={counts.join(', ') || '없음'}>
                  <span className="u-sr-only">
                    {date} {counts.join(', ') || '없음'}
                  </span>
                  <div
                    className={styles.bar}
                    style={{ height: `${(totalOf(day) / top) * 100}%` }}
                    aria-hidden="true"
                  >
                    {totalOf(day) > 0 && <b>{totalOf(day)}</b>}
                    {parts.map(
                      (part) =>
                        day[part.key] > 0 && (
                          <i
                            key={part.key}
                            className={styles[part.key]}
                            style={{ flexGrow: day[part.key] }}
                          />
                        ),
                    )}
                  </div>
                  <span className={styles.date} aria-hidden="true">
                    {date}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </StatusCard>
  );
}

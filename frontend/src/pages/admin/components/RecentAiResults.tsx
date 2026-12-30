import { Link } from 'react-router-dom';

import { aiVerdict } from '../../../features/reports/reportAi';
import type { AdminReport } from '../../../features/reports/reportApi';
import { timeAgo } from '../../../shared/utcTime';
import { reportResultText } from '../reportResult';

import { StatusCard, StatusEmpty } from './StatusCard';

import styles from './RecentAiResults.module.css';

const maxRows = 5;

/** AI가 끝낸 신고를 최근 것부터 보여준다. */
export function RecentAiResults({ reports }: { reports: AdminReport[] }) {
  const recent = [...reports]
    .sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? ''))
    .slice(0, maxRows);

  return (
    <StatusCard
      title="최근 AI 처리"
      aside={<Link to="/admin/reports/list?status=AI">전체 보기</Link>}
    >
      {recent.length === 0 ? (
        <StatusEmpty>AI가 처리한 신고가 없습니다.</StatusEmpty>
      ) : (
        <ul className={styles.list}>
          {recent.map((report) => (
            <li key={report.id}>
              <Link className="u-row-link" to={`/admin/reports/${report.id}`}>
                {report.targetCompanyName}
              </Link>
              <time dateTime={`${report.resolvedAt}Z`}>
                {report.resolvedAt && timeAgo(report.resolvedAt)}
              </time>
              <p>
                {aiVerdict(report).label} → {reportResultText(report)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </StatusCard>
  );
}

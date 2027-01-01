import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  aiVerdict,
  checkReason,
  reportGroup,
  type ReportGroup,
} from '../../features/reports/reportAi';
import type { AdminReport } from '../../features/reports/reportApi';
import { reportReasonLabel } from '../../features/reports/reportLabels';
import { useAdminReports } from '../../features/reports/reportQueries';
import { formatUtcDate } from '../../shared/utcTime';

import { AdminList, type AdminListTab } from './components/AdminList';
import { ReportSectionHeading } from './components/ReportSectionHeading';
import { reportResultText } from './reportResult';

import styles from './components/AdminList.module.css';

/** 탭마다 다른 네 번째 칸 */
const groups: Record<
  ReportGroup,
  { label: string; column: string; textOf: (report: AdminReport) => string }
> = {
  CHECK: { label: '확인 필요', column: '확인할 이유', textOf: checkReason },
  INVESTIGATING: {
    label: '조사 중',
    column: '신고한 기업',
    textOf: (report) => report.reporterCompanyName,
  },
  AI: { label: 'AI 처리', column: '처리 결과', textOf: reportResultText },
  ADMIN: { label: '관리자 처리', column: '처리 결과', textOf: reportResultText },
};

const tabs: AdminListTab<AdminReport>[] = (Object.keys(groups) as ReportGroup[]).map((key) => ({
  key,
  label: groups[key].label,
  matches: (report) => reportGroup(report) === key,
}));

export function AdminReportsPage() {
  const { data: reports, isPending, isError } = useAdminReports();
  const [query, setQuery] = useState('');

  if (isPending) return <p>신고 목록을 불러오는 중...</p>;
  if (isError) return <p role="alert">신고 목록을 불러오지 못했습니다.</p>;

  return (
    <AdminList
      title="신고"
      heading={<ReportSectionHeading />}
      items={reports}
      tabs={tabs}
      query={query}
      onQuery={setQuery}
      searchLabel="기업명, 신고 사유"
      textOf={(item) =>
        `${reportReasonLabel[item.reason]} ${item.targetCompanyName} ${item.reporterCompanyName}`
      }
    >
      {(visible) => {
        const { column, textOf } = groups[reportGroup(visible[0])];
        const resolved = visible[0].status === 'RESOLVED';
        const dateOf = (item: AdminReport) => formatUtcDate(item.resolvedAt ?? item.createdAt);

        return (
          <table className={`u-table ${styles.table} ${styles.evenTitle}`}>
            <thead>
              <tr>
                <th scope="col">신고당한 기업</th>
                <th scope="col">신고 사유</th>
                <th scope="col">AI 판단</th>
                <th scope="col">{column}</th>
                <th scope="col">{resolved ? '처리일' : '접수일'}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const { label, violation } = aiVerdict(item);
                const verdict = <b className={violation ? styles.red : ''}>{label}</b>;
                return (
                  <tr key={item.id}>
                    <th scope="row">
                      <Link className="u-row-link" to={`/admin/reports/${item.id}`}>
                        {item.targetCompanyName}
                      </Link>
                      <small className={styles.mobile}>
                        {verdict} · {textOf(item)} · {dateOf(item)}
                      </small>
                    </th>
                    <td>{reportReasonLabel[item.reason]}</td>
                    <td>{verdict}</td>
                    <td>{textOf(item)}</td>
                    <td>{dateOf(item)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      }}
    </AdminList>
  );
}

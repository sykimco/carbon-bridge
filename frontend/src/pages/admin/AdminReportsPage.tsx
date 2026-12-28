import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { AdminReport } from '../../features/reports/reportApi';
import {
  reportDecisionLabel,
  reportReasonLabel,
  reportStatusLabel,
} from '../../features/reports/reportLabels';
import { useAdminReports } from '../../features/reports/reportQueries';
import { formatDate } from '../support/supportFormat';

import { AdminList, type AdminListTab } from './components/AdminList';

import styles from './components/AdminList.module.css';

const tabs: AdminListTab<AdminReport>[] = (['PENDING', 'REVIEWING', 'RESOLVED'] as const).map(
  (status) => ({
    key: status,
    label: reportStatusLabel[status],
    matches: (item) => item.status === status,
  }),
);

export function AdminReportsPage() {
  const { data: reports, isPending, isError } = useAdminReports();
  const [query, setQuery] = useState('');

  if (isPending) return <p>신고 목록을 불러오는 중...</p>;
  if (isError) return <p role="alert">신고 목록을 불러오지 못했습니다.</p>;

  return (
    <AdminList
      title="신고 관리"
      items={reports}
      tabs={tabs}
      query={query}
      onQuery={setQuery}
      searchLabel="기업명, 신고 사유"
      textOf={(item) =>
        `${reportReasonLabel[item.reason]} ${item.targetCompanyName} ${item.reporterCompanyName}`
      }
    >
      {(visible) => (
        <table className={`u-table ${styles.table}`}>
          <thead>
            <tr>
              <th scope="col">신고 사유</th>
              <th scope="col">신고당한 기업</th>
              <th scope="col">신고한 기업</th>
              <th scope="col">{visible[0].status === 'RESOLVED' ? '결과' : '상태'}</th>
              <th scope="col">접수일</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => {
              const state = (
                <b className={item.decision && item.decision !== 'DISMISSED' ? styles.red : ''}>
                  {item.decision
                    ? reportDecisionLabel[item.decision]
                    : reportStatusLabel[item.status]}
                </b>
              );
              return (
                <tr key={item.id}>
                  <th scope="row">
                    <Link className="u-row-link" to={`/admin/reports/${item.id}`}>
                      {reportReasonLabel[item.reason]}
                    </Link>
                    <small className={styles.mobile}>
                      {state} · {item.targetCompanyName} · {formatDate(item.createdAt)}
                    </small>
                  </th>
                  <td>{item.targetCompanyName}</td>
                  <td>{item.reporterCompanyName}</td>
                  <td>{state}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </AdminList>
  );
}

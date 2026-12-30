import { Link } from 'react-router-dom';

import { aiVerdict } from '../../../features/reports/reportAi';
import type { AdminReport } from '../../../features/reports/reportApi';
import { timeAgo } from '../../../shared/utcTime';

import { StatusCard, StatusEmpty } from './StatusCard';

import styles from './ReportsToCheck.module.css';

const maxRows = 5;

/** 관리자가 확인할 신고. 오래 기다린 것부터 보여준다. */
export function ReportsToCheck({ reports }: { reports: AdminReport[] }) {
  return (
    <StatusCard
      title={
        <>
          관리자 확인 필요 <span className={styles.count}>{reports.length}</span>
        </>
      }
      aside={<Link to="/admin/reports/list?status=CHECK">전체 보기</Link>}
    >
      {reports.length === 0 ? (
        <StatusEmpty>확인할 신고가 없습니다.</StatusEmpty>
      ) : (
        <table className={`u-table ${styles.table}`}>
          <thead>
            <tr>
              <th scope="col">신고당한 기업</th>
              <th scope="col">AI 판단</th>
              <th scope="col">접수</th>
            </tr>
          </thead>
          <tbody>
            {reports
              .slice(-maxRows)
              .reverse()
              .map((report) => {
                const { label, violation } = aiVerdict(report);
                return (
                  <tr key={report.id}>
                    <th scope="row">
                      <Link className="u-row-link" to={`/admin/reports/${report.id}`}>
                        {report.targetCompanyName}
                      </Link>
                    </th>
                    <td>
                      <b className={violation ? styles.violation : undefined}>{label}</b>
                    </td>
                    <td>{timeAgo(report.createdAt)}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      )}
    </StatusCard>
  );
}

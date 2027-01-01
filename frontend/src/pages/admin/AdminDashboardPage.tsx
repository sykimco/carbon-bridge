import { Link } from 'react-router-dom';

import { StatSummary } from '../../components/ui/StatSummary';
import { useAdminCompanies } from '../../features/admin/adminCompanyQueries';
import { useAdminListings } from '../../features/admin/adminListingQueries';
import { useAdminInquiries } from '../../features/inquiries/inquiryQueries';
import { reportGroup } from '../../features/reports/reportAi';
import { reportReasonLabel } from '../../features/reports/reportLabels';
import { useAdminReports } from '../../features/reports/reportQueries';
import { formatDate } from '../support/supportFormat';

import { listingState } from './listingState';

import styles from './AdminDashboardPage.module.css';

const maxRows = 10;

/** 아직 못 불러온 값은 0으로 보이지 않게 —로 둔다. */
const count = (items: unknown[] | undefined, unit: string) =>
  items ? `${items.length}${unit}` : '—';

export function AdminDashboardPage() {
  const companies = useAdminCompanies();
  const reports = useAdminReports();
  const inquiries = useAdminInquiries();
  const listings = useAdminListings();

  const waitingCompanies = companies.data?.filter((item) => item.verificationStatus === 'PENDING');
  // AI가 조사 중이거나 처리한 신고는 관리자가 할 일이 아니다.
  const waitingReports = reports.data?.filter((item) => reportGroup(item) === 'CHECK');
  const waitingInquiries = inquiries.data?.filter((item) => item.status === 'PENDING');
  const openListings = listings.data?.filter((item) => listingState(item) === '모집 중');

  const waiting = [
    ...(waitingCompanies ?? []).map((item) => ({
      kind: '기업 인증',
      text: '인증 신청',
      company: item.companyName,
      createdAt: item.verificationRequestedAt ?? item.createdAt,
      to: `/admin/companies?status=PENDING&id=${item.id}`,
    })),
    ...(waitingReports ?? []).map((item) => ({
      kind: item.status === 'REVIEWING' ? '신고 (검토 중)' : '신고',
      text: reportReasonLabel[item.reason],
      company: item.targetCompanyName,
      createdAt: item.createdAt,
      to: `/admin/reports/${item.id}`,
    })),
    ...(waitingInquiries ?? []).map((item) => ({
      kind: '문의',
      text: item.title,
      company: item.companyName,
      createdAt: item.createdAt,
      to: `/admin/inquiries/${item.id}`,
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const queues = [companies, reports, inquiries];
  const loading = queues.some((query) => query.isPending);
  const failed = [...queues, listings].some((query) => query.isError);

  return (
    <div className="u-page">
      <h1 className="u-page-title">대시보드</h1>

      {failed && (
        <p role="alert" className={styles.alert}>
          일부 정보를 불러오지 못했습니다. 새로고침해 주세요.
        </p>
      )}

      <StatSummary
        stats={[
          {
            label: '승인 대기 기업',
            value: count(waitingCompanies, '곳'),
            meta: `전체 ${count(companies.data, '곳')}`,
            to: '/admin/companies?status=PENDING',
          },
          {
            label: '확인 필요 신고',
            value: count(waitingReports, '건'),
            meta: `전체 ${count(reports.data, '건')}`,
            to: '/admin/reports/list?status=CHECK',
          },
          {
            label: '답변 대기 문의',
            value: count(waitingInquiries, '건'),
            meta: `전체 ${count(inquiries.data, '건')}`,
            to: '/admin/inquiries',
          },
          {
            label: '모집 중인 매물',
            value: count(openListings, '건'),
            meta: `전체 ${count(listings.data, '건')}`,
            to: '/admin/listings?status=OPEN',
          },
        ]}
      />

      <section className={styles.card} aria-labelledby="waiting-title">
        <header>
          <h2 id="waiting-title">처리 대기</h2>
          {!loading && <span>{waiting.length}</span>}
        </header>
        {waiting.length > 0 ? (
          <table className={`u-table ${styles.table}`}>
            <thead>
              <tr>
                <th scope="col">구분</th>
                <th scope="col">내용</th>
                <th scope="col">기업</th>
                <th scope="col">접수일</th>
              </tr>
            </thead>
            <tbody>
              {waiting.slice(0, maxRows).map((item) => (
                <tr key={item.to}>
                  <td>{item.kind}</td>
                  <th scope="row">
                    <Link className="u-row-link" to={item.to}>
                      {item.text}
                    </Link>
                    <small>
                      {item.kind} · {item.company} · {formatDate(item.createdAt)}
                    </small>
                  </th>
                  <td>{item.company}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="u-empty">
            {loading
              ? '불러오는 중...'
              : failed
                ? '목록을 불러오지 못했습니다.'
                : '대기 중인 일이 없습니다.'}
          </p>
        )}
        {waiting.length > maxRows && (
          <p className={styles.more}>오래된 순서로 {maxRows}건만 보여줍니다.</p>
        )}
      </section>
    </div>
  );
}

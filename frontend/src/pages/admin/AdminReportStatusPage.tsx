import { useAdminAppeals } from '../../features/moderation/adminAppealQueries';
import { isInLastWeek, summarizeAi } from '../../features/reports/aiSummary';
import { reportGroup } from '../../features/reports/reportAi';
import { useAdminReports } from '../../features/reports/reportQueries';
import { timeAgo } from '../../shared/utcTime';
import { StatSummary } from '../../components/ui/StatSummary';

import { AiStatusBar } from './components/AiStatusBar';
import { AiVerdictChart } from './components/AiVerdictChart';
import { DailyReportChart } from './components/DailyReportChart';
import { RecentAiResults } from './components/RecentAiResults';
import { ReportsToCheck } from './components/ReportsToCheck';
import { ReportSectionHeading } from './components/ReportSectionHeading';

import styles from './AdminReportStatusPage.module.css';

/** AI가 신고를 잘 처리하고 있는지, 관리자가 할 일이 남았는지 본다. */
export function AdminReportStatusPage() {
  const { data: reports, isPending, isError } = useAdminReports();
  const { data: appeals } = useAdminAppeals();

  if (isPending) return <p>처리 현황을 불러오는 중...</p>;
  if (isError) return <p role="alert">처리 현황을 불러오지 못했습니다.</p>;

  const summary = summarizeAi(reports);
  const toCheck = reports.filter((report) => reportGroup(report) === 'CHECK');
  const oldest = toCheck.at(-1);
  const overturned = appeals?.filter(
    (appeal) =>
      appeal.decision === 'OVERTURNED' &&
      appeal.reportId !== null &&
      appeal.judgedByAi &&
      appeal.reviewedAt &&
      isInLastWeek(appeal.reviewedAt),
  ).length;

  return (
    <div className="u-page">
      <ReportSectionHeading />
      <AiStatusBar reports={reports} />

      <section className={styles.week} aria-labelledby="week-title">
        <h2 id="week-title">최근 7일</h2>
        <StatSummary
          stats={[
            {
              label: '조사한 신고',
              value: `${summary.investigated}건`,
              meta: `그 전 7일 ${summary.previousInvestigated}건`,
            },
            {
              label: 'AI가 끝낸 비율',
              value: summary.investigated
                ? `${Math.round((summary.resolvedByAi / summary.investigated) * 100)}%`
                : '—',
              meta: `${summary.investigated}건 중 ${summary.resolvedByAi}건`,
            },
            {
              label: '지금 확인 필요',
              value: `${toCheck.length}건`,
              meta: oldest ? `가장 오래된 신고 ${timeAgo(oldest.createdAt)}` : '남은 신고 없음',
              to: '/admin/reports/list?status=CHECK',
            },
            {
              label: '취소된 AI 판정',
              value: overturned === undefined ? '—' : `${summary.canceled + overturned}건`,
              meta: `이의제기로 ${overturned ?? '—'}건`,
            },
          ]}
        />
      </section>

      <div className={styles.grid}>
        <DailyReportChart days={summary.daily} />
        <AiVerdictChart verdicts={summary.verdicts} />
        <ReportsToCheck reports={toCheck} />
        <RecentAiResults reports={reports.filter((report) => report.resolvedByAi)} />
      </div>
    </div>
  );
}

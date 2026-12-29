import { useParams } from "react-router-dom";

import {
  reportReasonLabel,
  reportStatusLabel,
} from "../../features/reports/reportLabels";
import { useAdminReport } from "../../features/reports/reportQueries";
import { SupportNotFound } from "../support/components/SupportDetail";
import { formatDate } from "../support/supportFormat";

import { AdminDetail, Facts } from "./components/AdminDetail";
import { ReportAiAnalysisCard } from "./components/ReportAiAnalysisCard";
import { ReportChat } from "./components/ReportChat";
import { ReportDecisionPanel } from "./components/ReportDecisionPanel";

import styles from "./AdminDetail.module.css";

export function AdminReportDetailPage() {
  const { id: reportId } = useParams<{ id: string }>();
  const id = Number(reportId);
  const { data: report, isPending, isError } = useAdminReport(id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 신고 번호입니다.</p>;
  }
  if (isPending) return <p>신고를 불러오는 중...</p>;
  if (isError) {
    return (
      <SupportNotFound
        title="신고를 찾을 수 없습니다"
        text="존재하지 않는 신고입니다."
        listPath="/admin/reports"
      />
    );
  }

  return (
    <AdminDetail
      title={reportReasonLabel[report.reason]}
      meta={
        <>
          <b>{reportStatusLabel[report.status]}</b> ·{" "}
          {formatDate(report.createdAt)} 접수
        </>
      }
      backTo={`/admin/reports?status=${report.status}`}
      backLabel="신고 관리로"
      side={
        <>
          <ReportAiAnalysisCard analysis={report.aiAnalysis} />
          <ReportDecisionPanel key={report.id} report={report} />
        </>
      }
    >
      <section
        className={`u-box ${styles.card} ${styles.main}`}
        aria-label="신고 내용"
      >
        <Facts
          rows={[
            ["신고당한 기업", report.targetCompanyName],
            ["신고한 기업", report.reporterCompanyName],
          ]}
        />
        <div className={styles.text}>
          <h2>신고 내용</h2>
          <p>{report.description}</p>
        </div>
      </section>
      <ReportChat
        messages={report.messages}
        targetCompanyName={report.targetCompanyName}
      />
    </AdminDetail>
  );
}

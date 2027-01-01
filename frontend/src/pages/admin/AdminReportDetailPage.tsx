import { useParams } from "react-router-dom";

import {
  evidenceMessageIds,
  reportGroup,
  type ReportGroup,
} from "../../features/reports/reportAi";
import { reportReasonLabel } from "../../features/reports/reportLabels";
import { useAdminReport } from "../../features/reports/reportQueries";
import { formatUtcDate } from "../../shared/utcTime";
import { SupportNotFound } from "../support/components/SupportDetail";

import { AdminDetail, Facts } from "./components/AdminDetail";
import { ReportAiAnalysisCard } from "./components/ReportAiAnalysisCard";
import { ReportChat } from "./components/ReportChat";
import { ReportDecisionPanel } from "./components/ReportDecisionPanel";
import { ReportResultPanel } from "./components/ReportResultPanel";

import styles from "./AdminDetail.module.css";

const stateText: Record<ReportGroup, string> = {
  CHECK: "관리자 확인 필요",
  INVESTIGATING: "AI 조사 중",
  AI: "AI 처리",
  ADMIN: "관리자 처리",
};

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
        listPath="/admin/reports/list"
      />
    );
  }

  const group = reportGroup(report);

  return (
    <AdminDetail
      title={report.targetCompanyName}
      meta={
        <>
          {reportReasonLabel[report.reason]} 신고 ·{" "}
          {formatUtcDate(report.createdAt)} 접수 · <b>{stateText[group]}</b>
        </>
      }
      backTo={`/admin/reports/list?status=${group}`}
      backLabel="신고 목록으로"
      side={
        <>
          <ReportAiAnalysisCard report={report} />
          {report.status === "RESOLVED" ? (
            <ReportResultPanel report={report} />
          ) : (
            <ReportDecisionPanel key={report.id} report={report} />
          )}
        </>
      }
    >
      <section
        className={`u-box ${styles.card} ${styles.main}`}
        aria-label="신고 내용"
      >
        <Facts rows={[["신고한 기업", report.reporterCompanyName]]} />
        <div className={styles.text}>
          <h2>신고 내용</h2>
          <p>{report.description}</p>
        </div>
      </section>
      <ReportChat
        messages={report.messages}
        targetCompanyName={report.targetCompanyName}
        evidenceIds={evidenceMessageIds(report)}
      />
    </AdminDetail>
  );
}

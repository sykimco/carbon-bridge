import { useState } from "react";
import { isAxiosError } from "axios";

import type {
  AdminReportDetail,
  ReportDecision,
} from "../../../features/reports/reportApi";
import { reportDecisionLabel } from "../../../features/reports/reportLabels";
import {
  useResolveReport,
  useStartReportReview,
} from "../../../features/reports/reportQueries";
import { formatDate } from "../../support/supportFormat";
import { useMutation } from "@tanstack/react-query";
import {
  confirmReportIncident,
  type ReportViolationType,
} from "../../../features/reports/reportApi";
import { violationText } from "../../../features/reports/reportLabels";

import detail from "../AdminDetail.module.css";
import styles from "./ReportDecisionPanel.module.css";

/** 영구 정지는 서버가 이 화면에서 받지 않는다. */
const decisions: { value: ReportDecision; hint: string }[] = [
  { value: "DISMISSED", hint: "위반이 아니라고 판단합니다." },
  { value: "WARNING", hint: "위반을 확인하고 경고로 기록합니다." },
  { value: "SUSPENDED", hint: "계정 정지 결정으로 기록합니다." },
];

const errorText = (error: unknown) =>
  isAxiosError(error) && error.response?.status === 409
    ? "다른 관리자가 검토 중이거나 이미 처리한 신고입니다."
    : "저장하지 못했습니다. 다시 시도해 주세요.";

export function ReportDecisionPanel({ report }: { report: AdminReportDetail }) {
  const startReview = useStartReportReview();
  const resolveReport = useResolveReport();
  const [decision, setDecision] = useState<ReportDecision | null>(null);
  const [memo, setMemo] = useState("");
  const [tried, setTried] = useState(false);
  const noMemo = tried && !memo.trim();

  const resolve = () => {
    setTried(true);
    if (!decision || !memo.trim()) return;
    resolveReport.mutate({
      id: report.id,
      request: { decision, memo: memo.trim() },
    });
  };

  const findings = (report.aiAnalysis?.ollamaResult?.findings ?? []).filter(
    (finding) => finding.type !== "REPEATED_MESSAGES",
  );
  const [confirmedTypes, setConfirmedTypes] = useState<ReportViolationType[]>(
    [],
  );
  const confirmIncident = useMutation({
    mutationFn: () => confirmReportIncident(report.id, confirmedTypes),
  });

  function toggleViolation(type: ReportViolationType) {
    setConfirmedTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type],
    );
  }

  return (
    <section
      className={`u-box ${detail.card} ${detail.panel}`}
      aria-label="처리"
    >
      <h2>처리</h2>

      {report.status === "PENDING" && (
        <div className={styles.start}>
          <button
            type="button"
            className={detail.primary}
            disabled={startReview.isPending}
            onClick={() => startReview.mutate(report.id)}
          >
            {startReview.isPending ? "저장 중" : "검토 시작"}
          </button>
          {startReview.isError && (
            <p role="alert" className="u-field-error">
              {errorText(startReview.error)}
            </p>
          )}
        </div>
      )}

      {report.status === "REVIEWING" && (
        <>
          <div className={styles.choices} role="group" aria-label="처리 결과">
            {decisions.map(({ value }) => (
              <button
                key={value}
                type="button"
                aria-pressed={decision === value}
                onClick={() => setDecision(value)}
              >
                {reportDecisionLabel[value]}
              </button>
            ))}
          </div>
          {decision ? (
            <p className={detail.note}>
              {decisions.find((item) => item.value === decision)?.hint}
            </p>
          ) : (
            tried && (
              <p className={`${detail.note} ${detail.danger}`}>
                처리 결과를 골라 주세요.
              </p>
            )
          )}
          <label className={detail.field}>
            <span>처리 사유</span>
            <textarea
              rows={4}
              maxLength={2000}
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              aria-invalid={noMemo}
            />
            {noMemo && (
              <small className="u-field-error">
                처리 사유를 입력해 주세요.
              </small>
            )}
          </label>
          <div className={styles.start}>
            <button
              type="button"
              className={detail.primary}
              disabled={resolveReport.isPending}
              onClick={resolve}
            >
              {resolveReport.isPending ? "저장 중" : "처리 완료"}
            </button>
            {resolveReport.isError && (
              <p role="alert" className="u-field-error">
                {errorText(resolveReport.error)}
              </p>
            )}
          </div>
        </>
      )}

      {findings.length > 0 && (
        <div className={styles.start}>
          <fieldset
            disabled={confirmIncident.isPending || confirmIncident.isSuccess}
          >
            <legend>확정할 위반 유형</legend>
            <p className={detail.note}>
              같은 사건에 해당하는 유형만 선택해 주세요.
            </p>

            {findings.map((finding) => (
              <div key={finding.type}>
                <label>
                  <input
                    type="checkbox"
                    checked={confirmedTypes.includes(finding.type)}
                    onChange={() => toggleViolation(finding.type)}
                  />
                  {violationText[finding.type]}
                </label>
                <ul>
                  {finding.evidenceMessageIds.map((id) => {
                    const message = report.messages.find(
                      (item) => item.id === id,
                    );
                    return (
                      <li key={id}>
                        #{id}
                        {message ? ` ${message.content}` : ""}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </fieldset>

          <button
            type="button"
            className={detail.primary}
            disabled={
              confirmedTypes.length === 0 ||
              confirmIncident.isPending ||
              confirmIncident.isSuccess ||
              resolveReport.isPending
            }
            onClick={() => confirmIncident.mutate()}
          >
            {confirmIncident.isPending ? "확정 중" : "위반 확정 및 점수 부과"}
          </button>

          {confirmIncident.isSuccess && (
            <p role="status">
              {confirmIncident.data === null
                ? "이미 점수를 부과한 사건입니다."
                : `위반 점수 ${confirmIncident.data.incidentPoints}점을 부과했습니다.`}
              {confirmIncident.data?.restriction === "NEGOTIATION" &&
                " 24시간 이용 제한이 적용됐습니다."}
              {confirmIncident.data?.restriction === "TRADE_AND_CHAT" &&
                " 7일 이용 제한이 적용됐습니다."}
              {confirmIncident.data?.permanentReviewRequired &&
                " 영구 제한 심사가 필요합니다."}
            </p>
          )}

          {confirmIncident.isError && (
            <p role="alert" className="u-field-error">
              {isAxiosError<{ detail?: string }>(confirmIncident.error)
                ? (confirmIncident.error.response?.data?.detail ??
                  "위반을 확정하지 못했습니다.")
                : "위반을 확정하지 못했습니다."}
            </p>
          )}
        </div>
      )}

      {report.status === "RESOLVED" && (
        <div className={styles.result}>
          <strong>
            {report.decision
              ? reportDecisionLabel[report.decision]
              : "처리 완료"}
          </strong>
          <p>{report.resolutionMemo}</p>
          {report.resolvedAt && (
            <p className={detail.note}>{formatDate(report.resolvedAt)} 처리</p>
          )}
        </div>
      )}
    </section>
  );
}

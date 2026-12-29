import { ScoreRing } from "../../../assets/svg/admin/ScoreRing";
import type {
  ReportAiAnalysis,
  ReportAiLabel,
} from "../../../features/reports/reportApi";
import { violationText } from "../../../features/reports/reportLabels";
import detail from "../AdminDetail.module.css";
import styles from "./ReportAiAnalysisCard.module.css";

const statusText = {
  PENDING: "분석 중입니다.",
  READY: "분석이 끝났습니다.",
  FAILED: "분석하지 못했습니다.",
  SKIPPED: "신고당한 기업이 보낸 메시지가 없어 분석하지 않았습니다.",
} satisfies Record<ReportAiAnalysis["status"], string>;

const outcomeText = {
  DETECTED: "위반이 의심됩니다.",
  NONE: "위반으로 보이는 내용이 없습니다.",
  UNCERTAIN: "판단을 보류했습니다.",
} satisfies Record<NonNullable<ReportAiAnalysis["outcome"]>, string>;

const labelText: Record<ReportAiLabel, string> = {
  FRAUD: "사기 의심",
  SPAM: "스팸",
  ABUSE: "욕설·협박·괴롭힘",
  IMPERSONATION: "사칭 의심",
};

const percent = new Intl.NumberFormat("ko-KR", {
  style: "percent",
  maximumFractionDigits: 1,
});

export function ReportAiAnalysisCard({
  analysis,
}: {
  analysis: ReportAiAnalysis | null;
}) {
  const scores = Object.entries(analysis?.labelScores ?? {}) as [
    ReportAiLabel,
    number,
  ][];
  scores.sort((first, second) => second[1] - first[1]);
  const [top, ...others] = scores;

  return (
    <section
      className={`u-box ${detail.card} ${detail.panel}`}
      aria-label="AI 분석"
    >
      <h2>AI 분석</h2>
      {analysis?.ollamaResult ? (
        <div className={styles.message}>
          <p>
            {analysis.ollamaResult.verdict === "SPAM"
              ? "광고성 스팸이 의심됩니다."
              : analysis.outcome && outcomeText[analysis.outcome]}
          </p>
          {analysis.ollamaResult.evidenceMessageIds.length > 0 && (
            <p>
              근거 메시지 ID{" "}
              {analysis.ollamaResult.evidenceMessageIds.join(", ")}
            </p>
          )}
          {analysis.ollamaResult.findings.map((finding) => (
            <p key={finding.type}>
              <strong>{violationText[finding.type]}</strong>
              {" · "}근거 메시지 ID {finding.evidenceMessageIds.join(", ")}
            </p>
          ))}
        </div>
      ) : top ? (
        <div className={styles.result}>
          <ScoreRing
            score={Number(top[1])}
            scoreLabel={percent.format(Number(top[1]))}
            className={styles.ring}
            scoreClassName={styles.score}
          />
          <div>
            <span>예상 유형</span>
            <strong>{labelText[top[0]]}</strong>
            {others.map(([label, score]) => (
              <span key={label}>
                {labelText[label]} {percent.format(Number(score))}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className={styles.message} role="status">
          {!analysis
            ? "분석 결과가 없습니다."
            : analysis.outcome
              ? outcomeText[analysis.outcome]
              : statusText[analysis.status]}
        </p>
      )}
      <p className={detail.note}>참고용입니다. 결정은 관리자가 합니다.</p>
    </section>
  );
}

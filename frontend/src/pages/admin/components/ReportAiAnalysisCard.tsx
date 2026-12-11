import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import type {
  ReportAiAnalysis,
  ReportAiLabel,
} from '../../../features/reports/reportApi';

import styles from './ReportAiAnalysisCard.module.css';

const statusText = {
  PENDING: '분석 대기 중입니다.',
  READY: '분석이 완료되었습니다.',
  FAILED: 'AI 분석에 실패했습니다.',
  SKIPPED: '분석할 피신고자 발언이 없습니다.',
} satisfies Record<ReportAiAnalysis['status'], string>;

const outcomeText = {
  DETECTED: '위반 의심 정황이 탐지되었습니다.',
  NONE: '탐지된 위반 정황이 없습니다.',
  UNCERTAIN: 'AI가 판단을 보류했습니다.',
} satisfies Record<NonNullable<ReportAiAnalysis['outcome']>, string>;

const labelText: Record<ReportAiLabel, string> = {
  FRAUD: '사기 의심',
  SPAM: '스팸',
  ABUSE: '욕설·협박·괴롭힘',
  IMPERSONATION: '사칭 의심',
};

const percentFormat = new Intl.NumberFormat('ko-KR', {
  style: 'percent',
  maximumFractionDigits: 1,
});

export function ReportAiAnalysisCard({
  analysis,
}: {
  analysis: ReportAiAnalysis | null;
}) {
  const message = analysis?.outcome
    ? outcomeText[analysis.outcome]
    : analysis
      ? statusText[analysis.status]
      : '저장된 AI 분석 결과가 없습니다.';

  const scores = Object.entries(analysis?.labelScores ?? {}) as [
    ReportAiLabel,
    number,
  ][];
  scores.sort((first, second) => second[1] - first[1]);

  return (
    <Card>
      <CardHeader title="AI 분석 결과" subtitle="관리자 검토 참고용" />

      <div className={styles.body}>
        <p role="status">{message}</p>

        {scores.length > 0 && (
          <ul className={styles.labels} aria-label="유형별 모델 점수">
            {scores.map(([label, score]) => (
              <li key={label}>
                <Badge tone="amber">
                  {labelText[label]} · {percentFormat.format(score)}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        {analysis?.modelVersion && (
          <small>모델 버전 {analysis.modelVersion}</small>
        )}
      </div>
    </Card>
  );
}
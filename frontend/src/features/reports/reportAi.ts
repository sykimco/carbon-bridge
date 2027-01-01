import { toUtcDate } from '../../shared/utcTime';

import type { AdminReport, ReportAiLabel, ReportViolationType } from './reportApi';
import { violationText } from './reportLabels';

/** AI가 신고를 어디까지 조사했는지 */
export type AiState = 'none' | 'investigating' | 'failed' | 'done';

/** 신고 관리 목록의 탭 */
export type ReportGroup = 'CHECK' | 'INVESTIGATING' | 'AI' | 'ADMIN';

export interface AiVerdict {
  label: string;
  violation: boolean;
}

/** 서버가 조사 중에 꺼지면 결과가 오지 않는다. 이 시간이 지나면 실패로 본다. */
const investigationLimit = 10 * 60_000;

/** 예전 분류 모델의 라벨 */
const labelViolation: Record<ReportAiLabel, ReportViolationType> = {
  FRAUD: 'TRADE_FRAUD',
  SPAM: 'ADVERTISING_SPAM',
  ABUSE: 'INSULT',
  IMPERSONATION: 'COMPANY_IMPERSONATION',
};

export function aiState({ aiAnalysis, createdAt }: AdminReport): AiState {
  if (!aiAnalysis) return 'none';
  if (aiAnalysis.status === 'FAILED') return 'failed';
  if (aiAnalysis.status !== 'PENDING') return 'done';
  return Date.now() - toUtcDate(createdAt).getTime() < investigationLimit
    ? 'investigating'
    : 'failed';
}

export function reportGroup(report: AdminReport): ReportGroup {
  if (report.status === 'RESOLVED') return report.resolvedByAi ? 'AI' : 'ADMIN';
  return report.status === 'PENDING' && aiState(report) === 'investigating'
    ? 'INVESTIGATING'
    : 'CHECK';
}

function violationTypes({ aiAnalysis }: AdminReport): ReportViolationType[] {
  if (aiAnalysis?.ollamaResult) {
    const { findings, verdict } = aiAnalysis.ollamaResult;
    return findings.length === 0 && verdict === 'SPAM'
      ? ['ADVERTISING_SPAM']
      : findings.map((finding) => finding.type);
  }
  const scores = Object.entries(aiAnalysis?.labelScores ?? {}) as [ReportAiLabel, number][];
  return scores.sort((a, b) => b[1] - a[1]).map(([label]) => labelViolation[label]);
}

export function aiVerdict(report: AdminReport): AiVerdict {
  const plain = (label: string) => ({ label, violation: false });
  const state = aiState(report);
  if (state === 'none') return plain('조사 안 함');
  if (state === 'investigating') return plain('조사 중');
  if (state === 'failed') return plain('조사 실패');
  if (report.aiAnalysis?.status === 'SKIPPED') return plain('대화 없음');
  if (report.aiAnalysis?.outcome === 'NONE') return plain('위반 없음');

  const [first, ...others] = violationTypes(report);
  if (report.aiAnalysis?.outcome !== 'DETECTED' || !first) return plain('판단 불가');
  return {
    label: violationText[first] + (others.length > 0 ? ` 외 ${others.length}` : ''),
    violation: true,
  };
}

/** AI가 근거로 고른 메시지 */
export function evidenceMessageIds({ aiAnalysis }: AdminReport): Set<number> {
  const result = aiAnalysis?.ollamaResult;
  return new Set([
    ...(result?.evidenceMessageIds ?? []),
    ...(result?.findings.flatMap((finding) => finding.evidenceMessageIds) ?? []),
  ]);
}

/** AI가 끝내지 않고 관리자에게 넘긴 이유 */
export function checkReason(report: AdminReport): string {
  if (report.aiDecisionCanceledAt) return 'AI 판정 취소';
  if (report.status === 'REVIEWING') return '관리자 검토 중';

  const state = aiState(report);
  if (state === 'none') return 'AI 꺼짐';
  if (state === 'failed') return 'AI 응답 없음';
  if (report.aiAnalysis?.status === 'SKIPPED') return '상대 메시지 없음';
  if (report.aiAnalysis?.outcome === 'UNCERTAIN') return '근거 부족';

  const types = violationTypes(report);
  if (types.length > 1) return '위반 유형 여러 개';
  if (types.length === 1 && types[0] !== 'ADVERTISING_SPAM') return '자동 처리 대상 아님';
  return '자동 처리 안 됨';
}

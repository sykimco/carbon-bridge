import { toUtcDate } from '../../shared/utcTime';

import type { AdminReport } from './reportApi';
import { aiState, aiVerdict, reportGroup } from './reportAi';

const days = 7;

export interface DailyCount {
  date: Date;
  ai: number;
  admin: number;
  failed: number;
}

export interface VerdictCount {
  label: string;
  count: number;
  failed: boolean;
}

export interface AiSummary {
  investigated: number;
  previousInvestigated: number;
  resolvedByAi: number;
  canceled: number;
  daily: DailyCount[];
  verdicts: VerdictCount[];
}

/** 오늘을 0으로 센 며칠 전인지. 날짜는 보는 사람의 시간대로 나눈다. */
function daysAgo(value: string, today: Date) {
  const date = toUtcDate(value);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((today.getTime() - day.getTime()) / 86_400_000);
}

export const isInLastWeek = (value: string, now = new Date()) =>
  daysAgo(value, new Date(now.getFullYear(), now.getMonth(), now.getDate())) < days;

/** 최근 7일에 접수해 조사가 끝난 신고를 센다. 조사 중이거나 조사하지 않은 신고는 뺀다. */
export function summarizeAi(reports: AdminReport[], now = new Date()): AiSummary {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const investigated = reports
    .filter((report) => ['done', 'failed'].includes(aiState(report)))
    .map((report) => ({ report, ago: daysAgo(report.createdAt, today) }));
  const recent = investigated.filter(({ ago }) => ago < days);

  const daily = Array.from({ length: days }, (_, index): DailyCount => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - 1 - index));
    return { date, ai: 0, admin: 0, failed: 0 };
  });
  const verdicts = new Map<string, VerdictCount>();

  for (const { report, ago } of recent) {
    const failed = aiState(report) === 'failed';
    const day = daily[days - 1 - Math.max(ago, 0)];
    if (failed) day.failed += 1;
    else if (reportGroup(report) === 'AI') day.ai += 1;
    else day.admin += 1;

    const { label } = aiVerdict(report);
    const verdict = verdicts.get(label) ?? { label, count: 0, failed };
    verdict.count += 1;
    verdicts.set(label, verdict);
  }

  return {
    investigated: recent.length,
    previousInvestigated: investigated.filter(({ ago }) => ago >= days && ago < days * 2).length,
    resolvedByAi: recent.filter(({ report }) => report.resolvedByAi).length,
    canceled: reports.filter(
      ({ aiDecisionCanceledAt }) => aiDecisionCanceledAt && isInLastWeek(aiDecisionCanceledAt, now),
    ).length,
    daily,
    // 실패는 많아도 맨 아래에 둔다.
    verdicts: [...verdicts.values()].sort(
      (a, b) => Number(a.failed) - Number(b.failed) || b.count - a.count,
    ),
  };
}

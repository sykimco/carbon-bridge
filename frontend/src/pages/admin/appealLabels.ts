import type { AdminAppeal } from '../../features/moderation/adminAppealApi';

export const restrictionLabel: Record<AdminAppeal['restrictionType'], string> = {
  NEGOTIATION: '24시간 이용 제한',
  TRADE_AND_CHAT: '7일 이용 제한',
};

export const appealResultLabel: Record<NonNullable<AdminAppeal['decision']>, string> = {
  UPHELD: '판정 유지',
  CHANGED: '유형 변경',
  OVERTURNED: '판정 취소',
};

export const judgeLabel = (appeal: AdminAppeal) =>
  appeal.reportId === null ? '—' : appeal.judgedByAi ? 'AI' : '관리자';

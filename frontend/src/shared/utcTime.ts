/** 서버는 시간대 표시 없는 UTC 시각을 보낸다. */
export const toUtcDate = (value: string) =>
  new Date(/(Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`);

export const formatUtcDate = (value: string, withTime = false) =>
  toUtcDate(value).toLocaleString('ko-KR', {
    year: withTime ? undefined : 'numeric',
    month: 'long',
    day: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit', hour12: false }),
  });

export const formatUtcTime = (value: string) =>
  toUtcDate(value).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

export function timeAgo(value: string) {
  const minutes = Math.floor((Date.now() - toUtcDate(value).getTime()) / 60_000);
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}시간 전`;
  return `${Math.floor(minutes / (24 * 60))}일 전`;
}

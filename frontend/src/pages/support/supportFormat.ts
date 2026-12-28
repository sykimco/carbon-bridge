import type { Inquiry } from '../../features/inquiries/inquiryApi';

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

export const statusLabel: Record<Inquiry['status'], string> = {
  PENDING: '답변 대기',
  ANSWERED: '답변 완료',
};

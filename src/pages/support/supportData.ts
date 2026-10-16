export type Inquiry = {
  id: number;
  type: string;
  title: string;
  body: string;
  date: string;
  status: '답변 대기' | '답변 완료';
};
const starter: Inquiry[] = [
  {
    id: 1,
    type: '거래 협의',
    title: '거래 조건 수정 관련 문의',
    body: '제출한 거래 조건을 수정하고 싶습니다.',
    date: '2026.10.12',
    status: '답변 완료',
  },
];
export const loadInquiries = (): Inquiry[] => {
  try {
    return JSON.parse(localStorage.getItem('cb-inquiries') || 'null') || starter;
  } catch {
    return starter;
  }
};

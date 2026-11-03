export type Inquiry = {
  id: number;
  type: string;
  title: string;
  body: string;
  date: string;
  status: '답변 대기' | '답변 완료';
  replies?: InquiryReply[];
};

export interface InquiryReply {
  id: number;
  body: string;
  date: string;
}

const initialReply: InquiryReply = {
  id: 1,
  body: '안녕하세요. 제안 조건은 협의실에서 새 제안을 제출하여 갱신할 수 있습니다. 감사합니다.',
  date: '2026.10.12',
};
const starter: Inquiry[] = [
  {
    id: 1,
    type: '거래 협의',
    title: '거래 조건 수정 관련 문의',
    body: '제출한 거래 조건을 수정하고 싶습니다.',
    date: '2026.10.12',
    status: '답변 완료',
    replies: [initialReply],
  },
];
export const loadInquiries = (): Inquiry[] => {
  try {
    const stored = JSON.parse(localStorage.getItem('cb-inquiries') || 'null') as Inquiry[] | null;
    if (!Array.isArray(stored)) return starter;
    return stored.map((inquiry) => {
      const replies = Array.isArray(inquiry.replies) ? inquiry.replies : [];
      return {
        ...inquiry,
        replies,
        status: replies.length ? '답변 완료' : '답변 대기',
      };
    });
  } catch {
    return starter;
  }
};

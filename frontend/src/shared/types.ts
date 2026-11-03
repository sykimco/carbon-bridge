export type ListingSide = '매도' | '매수';
export type ListingStatus = '모집 중' | '모집 종료';
export type ListingVisibility = '공개' | '비공개';
export interface ListingModerationAction {
  action: ListingVisibility;
  reason?: string;
  at: string;
}
export interface Listing {
  id: number;
  side: ListingSide;
  title: string;
  company: string;
  vintage: number;
  quantity: number;
  price: number;
  status: ListingStatus;
  date: string;
  description: string;
  verified: boolean;
  owned?: boolean;
  requests: number;
  visibility?: ListingVisibility;
  moderationReason?: string;
  moderationHistory?: ListingModerationAction[];
}
export interface Message {
  id: number;
  author: 'me' | 'other' | 'system';
  text: string;
  time: string;
}
export interface Proposal {
  quantity: number;
  price: number;
  at: string;
}
export interface Negotiation {
  id: number;
  listingId: number;
  company: string;
  status: '요청 대기' | '협의 중' | '합의 완료' | '거절됨' | '종료';
  requesterCompany?: string;
  recipientCompany?: string;
  rejectionReason?: string;
  unread: number;
  updated: string;
  messages: Message[];
  myProposal?: Proposal;
  theirProposal?: Proposal;
}
export interface Notice {
  id: number;
  title: string;
  date: string;
  important?: boolean;
  body: string;
}

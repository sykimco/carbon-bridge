import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  initialListings,
  initialNegotiations,
  notices as initialNotices,
} from '../shared/mockData';
import type { Listing, Message, Negotiation, Notice, Proposal } from '../shared/types';
import { loadInquiries, type Inquiry, type InquiryReply } from '../pages/support/supportData';
import { DEMO_COMPANY, getNegotiationParticipants } from '../shared/negotiationParticipants';

interface PrototypeState {
  listings: Listing[];
  negotiations: Negotiation[];
  previewCompany: string;
  setPreviewCompany: (company: string) => void;
  notices: Notice[];
  inquiries: Inquiry[];
  notifications: string[];
  createListing: (
    value: Omit<Listing, 'id' | 'date' | 'company' | 'verified' | 'owned' | 'requests' | 'status'>,
  ) => number;
  updateListing: (id: number, patch: Partial<Listing>) => void;
  deleteListing: (id: number) => void;
  hideListing: (id: number, reason: string) => void;
  restoreListing: (id: number) => void;
  createNotice: (value: Pick<Notice, 'title' | 'body' | 'important'>) => number;
  updateNotice: (id: number, value: Pick<Notice, 'title' | 'body' | 'important'>) => void;
  deleteNotice: (id: number) => void;
  createInquiry: (value: Pick<Inquiry, 'type' | 'title' | 'body'>) => number;
  addInquiryReply: (inquiryId: number, body: string) => void;
  updateInquiryReply: (inquiryId: number, replyId: number, body: string) => void;
  deleteInquiryReply: (inquiryId: number, replyId: number) => void;
  requestNegotiation: (listing: Listing) => number;
  respondToNegotiation: (id: number, decision: 'accept' | 'reject', reason?: string) => void;
  updateNegotiation: (id: number, patch: Partial<Negotiation>) => void;
  sendMessage: (id: number, text: string) => void;
  sendProposal: (id: number, proposal: Proposal) => void;
  clearNotifications: () => void;
}
const Context = createContext<PrototypeState | null>(null);
const getStored = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};
const now = () => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('.');
};

export function PrototypeProvider({ children }: { children: ReactNode }) {
  const [listings, setListings] = useState<Listing[]>(() =>
    getStored('cb-listings', initialListings),
  );
  const [negotiations, setNegotiations] = useState<Negotiation[]>(() =>
    getStored('cb-negotiations', initialNegotiations),
  );
  const [previewCompany, setPreviewCompanyState] = useState(DEMO_COMPANY);
  const setPreviewCompany = (company: string) => {
    if (import.meta.env.DEV) setPreviewCompanyState(company);
  };
  const [notices, setNotices] = useState<Notice[]>(() => getStored('cb-notices', initialNotices));
  const [inquiries, setInquiries] = useState<Inquiry[]>(loadInquiries);
  const [notifications, setNotifications] = useState<string[]>([
    '한빛제철에서 새로운 메시지를 보냈습니다.',
    '그린에너지 주식회사 협의 요청이 접수되었습니다.',
  ]);
  const saveListings = (next: Listing[]) => {
    setListings(next);
    localStorage.setItem('cb-listings', JSON.stringify(next));
  };
  const saveNegotiations = (next: Negotiation[]) => {
    setNegotiations(next);
    localStorage.setItem('cb-negotiations', JSON.stringify(next));
  };
  const saveNotices = (next: Notice[]) => {
    setNotices(next);
    localStorage.setItem('cb-notices', JSON.stringify(next));
  };
  const saveInquiries = (next: Inquiry[]) => {
    setInquiries(next);
    localStorage.setItem('cb-inquiries', JSON.stringify(next));
  };
  const createListing: PrototypeState['createListing'] = (value) => {
    const id = Math.max(...listings.map((item) => item.id), 1048) + 1;
    saveListings([
      {
        ...value,
        id,
        date: new Date().toLocaleDateString('ko-KR').replaceAll(' ', ''),
        company: '탄소브릿지 데모기업',
        verified: true,
        owned: true,
        requests: 0,
        status: '모집 중',
        visibility: '공개',
      },
      ...listings,
    ]);
    setNotifications((prev) => ['새 거래 게시물이 등록되었습니다.', ...prev]);
    return id;
  };
  const updateListing = (id: number, patch: Partial<Listing>) =>
    saveListings(listings.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const deleteListing = (id: number) => saveListings(listings.filter((item) => item.id !== id));
  const hideListing: PrototypeState['hideListing'] = (id, reason) => {
    const trimmedReason = reason.trim();
    if (!trimmedReason) return;
    saveListings(
      listings.map((item) =>
        item.id === id && item.visibility !== '비공개'
          ? {
              ...item,
              visibility: '비공개',
              moderationReason: trimmedReason,
              moderationHistory: [
                ...(item.moderationHistory ?? []),
                { action: '비공개', reason: trimmedReason, at: new Date().toISOString() },
              ],
            }
          : item,
      ),
    );
  };
  const restoreListing: PrototypeState['restoreListing'] = (id) =>
    saveListings(
      listings.map((item) =>
        item.id === id && item.visibility === '비공개'
          ? {
              ...item,
              visibility: '공개',
              moderationReason: undefined,
              moderationHistory: [
                ...(item.moderationHistory ?? []),
                { action: '공개', at: new Date().toISOString() },
              ],
            }
          : item,
      ),
    );
  const createNotice: PrototypeState['createNotice'] = (value) => {
    const id = Math.max(0, ...notices.map((item) => item.id)) + 1;
    saveNotices([
      {
        ...value,
        id,
        date: today(),
      },
      ...notices,
    ]);
    return id;
  };
  const updateNotice: PrototypeState['updateNotice'] = (id, value) =>
    saveNotices(notices.map((item) => (item.id === id ? { ...item, ...value } : item)));
  const deleteNotice: PrototypeState['deleteNotice'] = (id) =>
    saveNotices(notices.filter((item) => item.id !== id));
  const createInquiry: PrototypeState['createInquiry'] = (value) => {
    const id = Math.max(Date.now(), ...inquiries.map((item) => item.id + 1));
    saveInquiries([
      {
        ...value,
        id,
        date: today(),
        status: '답변 대기',
        replies: [],
      },
      ...inquiries,
    ]);
    return id;
  };
  const addInquiryReply: PrototypeState['addInquiryReply'] = (inquiryId, body) => {
    const inquiry = inquiries.find((item) => item.id === inquiryId);
    if (!inquiry || !body.trim()) return;
    const replies = inquiry.replies ?? [];
    const reply: InquiryReply = {
      id: Math.max(Date.now(), ...replies.map((item) => item.id + 1)),
      body: body.trim(),
      date: `${today()} ${now()}`,
    };
    saveInquiries(
      inquiries.map((item) =>
        item.id === inquiryId
          ? { ...item, replies: [...replies, reply], status: '답변 완료' }
          : item,
      ),
    );
  };
  const updateInquiryReply: PrototypeState['updateInquiryReply'] = (inquiryId, replyId, body) => {
    if (!body.trim()) return;
    saveInquiries(
      inquiries.map((item) =>
        item.id === inquiryId
          ? {
              ...item,
              replies: (item.replies ?? []).map((reply) =>
                reply.id === replyId ? { ...reply, body: body.trim() } : reply,
              ),
            }
          : item,
      ),
    );
  };
  const deleteInquiryReply: PrototypeState['deleteInquiryReply'] = (inquiryId, replyId) => {
    saveInquiries(
      inquiries.map((item) => {
        if (item.id !== inquiryId) return item;
        const replies = (item.replies ?? []).filter((reply) => reply.id !== replyId);
        return { ...item, replies, status: replies.length ? '답변 완료' : '답변 대기' };
      }),
    );
  };
  const requestNegotiation = (listing: Listing) => {
    const found = negotiations.find(
      (item) =>
        item.listingId === listing.id &&
        item.status !== '종료' &&
        item.status !== '거절됨' &&
        getNegotiationParticipants(item, listing).requester === DEMO_COMPANY,
    );
    if (found) return found.id;
    const id = Math.max(...negotiations.map((item) => item.id), 303) + 1;
    saveNegotiations([
      {
        id,
        listingId: listing.id,
        company: listing.company,
        requesterCompany: DEMO_COMPANY,
        recipientCompany: listing.company,
        status: '요청 대기',
        unread: 0,
        updated: '방금 전',
        messages: [],
      },
      ...negotiations,
    ]);
    saveListings(
      listings.map((item) =>
        item.id === listing.id ? { ...item, requests: item.requests + 1 } : item,
      ),
    );
    setNotifications((prev) => [`${listing.company}에 협의를 요청했습니다.`, ...prev]);
    return id;
  };
  const respondToNegotiation: PrototypeState['respondToNegotiation'] = (id, decision, reason) => {
    const room = negotiations.find((item) => item.id === id);
    const listing = listings.find((item) => item.id === room?.listingId);
    if (!room || !listing || room.status !== '요청 대기') return;
    if (getNegotiationParticipants(room, listing).recipient !== previewCompany) return;
    const accepted = decision === 'accept';
    saveNegotiations(
      negotiations.map((item) =>
        item.id === id
          ? {
              ...item,
              status: accepted ? '협의 중' : '거절됨',
              rejectionReason: accepted ? undefined : reason?.trim() || undefined,
              updated: '방금 전',
              messages: accepted
                ? [
                    ...item.messages,
                    {
                      id: Date.now(),
                      author: 'system' as const,
                      text: '협의 요청이 수락되었습니다. 채팅과 조건 제안을 시작할 수 있습니다.',
                      time: now(),
                    },
                  ]
                : item.messages,
            }
          : item,
      ),
    );
  };
  const updateNegotiation = (id: number, patch: Partial<Negotiation>) =>
    saveNegotiations(negotiations.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const sendMessage = (id: number, text: string) =>
    saveNegotiations(
      negotiations.map((item) => {
        if (item.id !== id || item.status !== '협의 중' || !text.trim()) return item;
        const listing = listings.find((entry) => entry.id === item.listingId);
        if (!listing) return item;
        const { requester, recipient } = getNegotiationParticipants(item, listing);
        if (previewCompany !== requester && previewCompany !== recipient) return item;
        const message: Message = {
          id: Date.now(),
          author: previewCompany === DEMO_COMPANY ? 'me' : 'other',
          text: text.trim(),
          time: now(),
        };
        return { ...item, messages: [...item.messages, message], updated: '방금 전' };
      }),
    );
  const sendProposal = (id: number, proposal: Proposal) => {
    const target = negotiations.find((item) => item.id === id);
    if (!target || target.status !== '협의 중') return;
    const listing = listings.find((item) => item.id === target.listingId);
    if (!listing) return;
    const { requester, recipient } = getNegotiationParticipants(target, listing);
    if (previewCompany !== requester && previewCompany !== recipient) return;
    const isDemoCompany = previewCompany === DEMO_COMPANY;
    const matched =
      (isDemoCompany ? target.theirProposal : target.myProposal)?.quantity === proposal.quantity &&
      (isDemoCompany ? target.theirProposal : target.myProposal)?.price === proposal.price;
    const alreadyAgreed = negotiations.some(
      (item) =>
        item.listingId === target.listingId && item.id !== id && item.status === '합의 완료',
    );
    const agreed = matched && !alreadyAgreed;
    if (agreed)
      saveListings(
        listings.map((item) =>
          item.id === target.listingId ? { ...item, status: '모집 종료' } : item,
        ),
      );
    saveNegotiations(
      negotiations.map((item) => {
        if (
          item.id !== id &&
          agreed &&
          item.listingId === target.listingId &&
          item.status !== '합의 완료'
        )
          return { ...item, status: '종료' };
        if (item.id !== id) return item;
        const message: Message = {
          id: Date.now(),
          author: 'system',
          text: alreadyAgreed
            ? '이 게시물은 다른 협의실에서 이미 합의되었습니다.'
            : agreed
              ? '양측의 최신 제안 조건이 일치했습니다. 데모에서 조건 합의 완료로 표시합니다.'
              : `새 거래 조건을 제안했습니다 · ${proposal.quantity.toLocaleString()}t / ${proposal.price.toLocaleString()}원`,
          time: now(),
        };
        return {
          ...item,
          myProposal: isDemoCompany ? proposal : item.myProposal,
          theirProposal: isDemoCompany ? item.theirProposal : proposal,
          status: agreed ? '합의 완료' : alreadyAgreed ? '종료' : '협의 중',
          messages: [...item.messages, message],
          updated: '방금 전',
        };
      }),
    );
  };
  const value = useMemo(
    () => ({
      listings,
      negotiations,
      previewCompany,
      setPreviewCompany,
      notices,
      inquiries,
      notifications,
      createListing,
      updateListing,
      deleteListing,
      hideListing,
      restoreListing,
      createNotice,
      updateNotice,
      deleteNotice,
      createInquiry,
      addInquiryReply,
      updateInquiryReply,
      deleteInquiryReply,
      requestNegotiation,
      respondToNegotiation,
      updateNegotiation,
      sendMessage,
      sendProposal,
      clearNotifications: () => setNotifications([]),
    }),
    [listings, negotiations, notices, inquiries, notifications, previewCompany],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePrototype() {
  const value = useContext(Context);
  if (!value) throw new Error('PrototypeProvider missing');
  return value;
}

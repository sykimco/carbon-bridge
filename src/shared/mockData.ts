import type { Listing, Negotiation, Notice } from './types';

export const initialListings: Listing[] = [
  { id: 1048, side: '매도', title: 'KAU 2025 할당배출권 매도', company: '그린에너지 주식회사', vintage: 2025, quantity: 12500, price: 14200, status: '모집 중', date: '2026.10.16', description: '2025년 할당배출권 매도 희망합니다. 거래 조건과 수량은 협의 가능합니다.', verified: true, requests: 4 },
  { id: 1047, side: '매수', title: 'KAU 2025 배출권 매수 요청', company: '한빛제철', vintage: 2025, quantity: 8000, price: 13950, status: '모집 중', date: '2026.10.15', description: '2025년 이행연도 배출권을 매수하고자 합니다. 분할 거래 협의 가능합니다.', verified: true, requests: 2 },
  { id: 1046, side: '매도', title: 'KAU 2026 배출권 2만 톤 매도', company: '에코소재산업', vintage: 2026, quantity: 20000, price: 14500, status: '모집 중', date: '2026.10.15', description: '일괄 거래 우선으로 검토합니다.', verified: true, requests: 6 },
  { id: 1045, side: '매수', title: 'KAU 2024 잔여 물량 매수', company: '대양물류', vintage: 2024, quantity: 5000, price: 13700, status: '모집 중', date: '2026.10.14', description: '잔여 물량 매수합니다. 수량 협의 가능합니다.', verified: true, requests: 1 },
  { id: 1044, side: '매도', title: 'KAU 2025 배출권 6,000톤', company: '탄소브릿지 데모기업', vintage: 2025, quantity: 6000, price: 14100, status: '모집 중', date: '2026.10.13', description: '보유 중인 할당배출권 매도합니다. 담당자와 협의 후 진행합니다.', verified: true, owned: true, requests: 3 },
  { id: 1043, side: '매수', title: 'KAU 2026 안정적 매수 희망', company: '서린화학', vintage: 2026, quantity: 15000, price: 14050, status: '모집 중', date: '2026.10.12', description: '중장기 매수 계획에 따라 거래 상대를 찾습니다.', verified: true, requests: 0 },
  { id: 1042, side: '매도', title: 'KAU 2024 소량 매도', company: '탄소브릿지 데모기업', vintage: 2024, quantity: 3200, price: 13800, status: '모집 종료', date: '2026.10.10', description: '모집이 종료된 게시물입니다.', verified: true, owned: true, requests: 1 },
];

export const initialNegotiations: Negotiation[] = [
  { id: 301, listingId: 1044, company: '한빛제철', status: '협의 중', unread: 2, updated: '오늘 10:42', myProposal: { quantity: 6000, price: 14100, at: '어제 16:20' }, theirProposal: { quantity: 5500, price: 13900, at: '오늘 10:38' }, messages: [
    { id: 1, author: 'system', text: '협의가 시작되었습니다. 조건 제안은 거래 교환창에서 제출해 주세요.', time: '어제 14:02' },
    { id: 2, author: 'other', text: '안녕하세요. 등록하신 KAU 2025 매물 관련해서 문의드립니다.', time: '어제 14:03' },
    { id: 3, author: 'me', text: '안녕하세요. 희망하시는 거래 수량을 알려주시면 검토하겠습니다.', time: '어제 14:08' },
    { id: 4, author: 'other', text: '5,500톤 정도 매수를 희망합니다. 단가 조정이 가능할까요?', time: '오늘 10:42' },
  ] },
  { id: 302, listingId: 1048, company: '그린에너지 주식회사', status: '요청 대기', unread: 0, updated: '어제 15:18', messages: [{ id: 1, author: 'system', text: '그린에너지 주식회사에 협의를 요청했습니다.', time: '어제 15:18' }] },
  { id: 303, listingId: 1042, company: '미래시멘트', status: '합의 완료', unread: 0, updated: '10.11 11:30', myProposal: { quantity: 3200, price: 13800, at: '10.11 11:20' }, theirProposal: { quantity: 3200, price: 13800, at: '10.11 11:30' }, messages: [{ id: 1, author: 'system', text: '양측의 최신 제안이 일치하여 조건 합의가 완료되었습니다.', time: '10.11 11:30' }] },
];

export const notices: Notice[] = [
  { id: 1, title: 'Carbon Bridge 데모 서비스 이용 안내', date: '2026.10.16', important: true, body: '이 화면은 서비스 사용 흐름을 검토하기 위한 프로토타입입니다. 실제 거래 및 배출권 이전은 진행되지 않습니다.' },
  { id: 2, title: '기업 인증 및 거래 게시물 운영 정책 안내', date: '2026.10.12', important: true, body: '기업 신원 인증과 배출권 보유 증빙은 별도 상태로 표시됩니다. 매도 게시물 등록 시 보유 증빙은 선택 제출입니다.' },
  { id: 3, title: '협의실 거래 조건 제안 방법', date: '2026.10.08', body: '수량과 단가를 입력한 뒤 제안 보내기를 선택하세요. 채팅 메시지만으로는 거래 조건이 합의되지 않습니다.' },
];

export const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;
export const amount = (value: number) => value.toLocaleString('ko-KR');

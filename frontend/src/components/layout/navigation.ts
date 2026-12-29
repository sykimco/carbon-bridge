export interface NavItem {
  path: string;
  /** 현재 메뉴인지 볼 때 쓰는 경로. 없으면 path를 쓴다. */
  match?: string;
  label: string;
}

export const userNavigation: NavItem[] = [
  { path: '/dashboard', label: '대시보드' },
  { path: '/market', label: '거래 마켓' },
  { path: '/my/listings', label: '내 거래 관리' },
  { path: '/negotiations', label: '거래 협의' },
  { path: '/trades', label: '거래 내역' },
  { path: '/support/guide', match: '/support', label: '고객지원' },
];

export const adminNavigation: NavItem[] = [
  { path: '/admin/dashboard', label: '대시보드' },
  { path: '/admin/companies', label: '기업 관리' },
  { path: '/admin/listings', label: '게시물 관리' },
  { path: '/admin/reports', label: '신고 관리' },
  { path: '/admin/moderation/appeals', label: '이의제기 관리' },
  { path: '/admin/inquiries', label: '문의 관리' },
  { path: '/admin/notices', label: '공지 관리' },
];

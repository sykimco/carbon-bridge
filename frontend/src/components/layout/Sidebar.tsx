import {
  Building2,
  CircleHelp,
  FileText,
  History,
  LayoutDashboard,
  MessagesSquare,
  Store,
} from 'lucide-react';

import { SidebarFrame, type SidebarItem, type SidebarProps } from './SidebarFrame';

const navGroups: SidebarItem[][] = [
  [
    { path: '/dashboard', label: '대시보드', icon: LayoutDashboard },
    { path: '/market', label: '거래 마켓', icon: Store },
    { path: '/my/listings', label: '내 거래 관리', icon: FileText },
    { path: '/negotiations', label: '거래 협의', icon: MessagesSquare },
    { path: '/trades', label: '거래 내역', icon: History },
  ],
  [
    { path: '/company', label: '기업 정보', icon: Building2 },
    { path: '/support/guide', match: '/support', label: '고객지원', icon: CircleHelp },
  ],
];

export function Sidebar(props: SidebarProps) {
  return <SidebarFrame {...props} homePath="/dashboard" menuLabel="주 메뉴" groups={navGroups} />;
}

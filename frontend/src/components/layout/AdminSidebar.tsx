import {
  Building2,
  FileText,
  Flag,
  LayoutDashboard,
  Megaphone,
  MessageCircleQuestion,
} from 'lucide-react';

import { SidebarFrame, type SidebarItem, type SidebarProps } from './SidebarFrame';

import styles from './AdminSidebar.module.css';

const adminNavigation: SidebarItem[] = [
  { path: '/admin/dashboard', label: '대시보드', icon: LayoutDashboard },
  { path: '/admin/companies', label: '기업 관리', icon: Building2 },
  { path: '/admin/listings', label: '게시물 관리', icon: FileText },
  { path: '/admin/reports', label: '신고 관리', icon: Flag },
  { path: '/admin/inquiries', label: '문의 관리', icon: MessageCircleQuestion },
  { path: '/admin/notices', label: '공지 관리', icon: Megaphone },
];

export function AdminSidebar(props: SidebarProps) {
  return (
    <SidebarFrame
      {...props}
      homePath="/admin/dashboard"
      menuLabel="관리자 메뉴"
      groups={[adminNavigation]}
      role={<small className={styles.role}>관리자</small>}
    />
  );
}

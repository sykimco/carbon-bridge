import {
  Building2,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Megaphone,
  SquareChartGantt,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../../app/AuthContext';

import baseStyles from './Sidebar.module.css';
import styles from './AdminSidebar.module.css';

const adminNavigation = [
  { path: '/admin/dashboard', label: '대시보드', icon: LayoutDashboard },
  { path: '/admin/companies', label: '기업 관리', icon: Building2 },
  { path: '/admin/listings', label: '게시물 관리', icon: SquareChartGantt },
  { path: '/admin/inquiries', label: '문의 관리', icon: CircleHelp },
  { path: '/admin/notices', label: '공지 관리', icon: Megaphone },
];

interface AdminSidebarProps {
  mobileOpen: boolean;
  onCloseMenu: () => void;
}

export function AdminSidebar({ mobileOpen, onCloseMenu }: AdminSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { previewRole, signOut } = useAuth();

  const select = (path: string) => {
    navigate(path);
    onCloseMenu();
  };

  return (
    <>
      <aside
        className={`${baseStyles.sidebar} ${styles.adminSidebar} ${mobileOpen ? baseStyles.mobileOpen : ''}`}
      >
        <button
          className={baseStyles.brand}
          onClick={() => select('/admin/dashboard')}
          aria-label="Carbon Bridge 관리자 대시보드"
        >
          <span className={baseStyles.brandMark}>
            C<span>B</span>
          </span>
          <span>
            <strong>Carbon Bridge</strong>
            <small>관리자 워크스페이스</small>
          </span>
        </button>
        <nav className={baseStyles.nav} aria-label="관리자 메뉴">
          <div className={baseStyles.group}>
            {adminNavigation.map((item) => (
              <button
                key={item.path}
                className={`${baseStyles.navItem} ${pathname === item.path || pathname.startsWith(`${item.path}/`) ? baseStyles.active : ''}`}
                onClick={() => select(item.path)}
              >
                <item.icon size={15} strokeWidth={1.7} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
        <div className={baseStyles.sidebarBottom}>
          {import.meta.env.DEV && previewRole === 'ADMIN' && (
            <p className={styles.previewNote}>개발용 미리보기 · 인증되지 않음</p>
          )}
          <button
            className={baseStyles.navItem}
            onClick={() => {
              signOut();
              select('/login');
            }}
          >
            <LogOut size={15} strokeWidth={1.7} />
            <span>{previewRole === 'ADMIN' ? '미리보기 종료' : '로그아웃'}</span>
          </button>
        </div>
      </aside>
      {mobileOpen && (
        <button className={baseStyles.mobileScrim} onClick={onCloseMenu} aria-label="메뉴 닫기" />
      )}
    </>
  );
}

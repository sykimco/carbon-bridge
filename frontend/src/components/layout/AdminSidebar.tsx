import {
  Building2,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Megaphone,
  SquareChartGantt,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';

import baseStyles from './Sidebar.module.css';
import styles from './AdminSidebar.module.css';

const adminNavigation = [
  { path: '/admin/dashboard', label: '대시보드', icon: LayoutDashboard },
  { path: '/admin/companies', label: '기업 관리', icon: Building2 },
  { path: '/admin/listings', label: '게시물 관리', icon: SquareChartGantt },
  {path:'/admin/reports', label:"신고 관리",
    icon: CircleHelp
  },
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
  const logoutMutation = useLogout();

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
          <button
            className={baseStyles.navItem}
            onClick={() => logoutMutation.mutate(undefined, { onSuccess: () => select('/login') })}
            disabled={logoutMutation.isPending}
          >
            <LogOut size={15} strokeWidth={1.7} />
            <span>로그아웃</span>
          </button>
          {logoutMutation.isError && <p role="alert">로그아웃에 실패했습니다. 다시 시도해 주세요.</p>}
        </div>
      </aside>
      {mobileOpen && (
        <button className={baseStyles.mobileScrim} onClick={onCloseMenu} aria-label="메뉴 닫기" />
      )}
    </>
  );
}

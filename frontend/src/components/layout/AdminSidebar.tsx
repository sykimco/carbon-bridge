import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';

import adminStyles from './AdminSidebar.module.css';
import styles from './Sidebar.module.css';

const adminNavigation = [
  { path: '/admin/dashboard', label: '대시보드' },
  { path: '/admin/companies', label: '기업 관리' },
  { path: '/admin/listings', label: '게시물 관리' },
  { path: '/admin/reports', label: '신고 관리' },
  { path: '/admin/inquiries', label: '문의 관리' },
  { path: '/admin/notices', label: '공지 관리' },
];

interface AdminSidebarProps {
  mobileOpen: boolean;
  onCloseMenu: () => void;
}

export function AdminSidebar({ mobileOpen, onCloseMenu }: AdminSidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return (
    <>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ''}`}>
        <Link className={styles.brand} to="/admin/dashboard" onClick={onCloseMenu}>
          Carbon Bridge
          <small className={adminStyles.role}>관리자</small>
        </Link>
        <nav className={styles.nav} aria-label="관리자 메뉴">
          <div className={styles.group}>
            {adminNavigation.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`${styles.navItem} ${isActive(item.path) ? styles.active : ''}`}
                aria-current={isActive(item.path) ? 'page' : undefined}
                onClick={onCloseMenu}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <div className={styles.sidebarBottom}>
          <button
            type="button"
            className={styles.navItem}
            onClick={() =>
              logoutMutation.mutate(undefined, {
                onSuccess: () => {
                  navigate('/login');
                  onCloseMenu();
                },
              })
            }
            disabled={logoutMutation.isPending}
          >
            로그아웃
          </button>
          {logoutMutation.isError && (
            <p role="alert">로그아웃에 실패했습니다. 다시 시도해 주세요.</p>
          )}
        </div>
      </aside>
      {mobileOpen && (
        <button
          type="button"
          className={styles.mobileScrim}
          onClick={onCloseMenu}
          aria-label="메뉴 닫기"
        />
      )}
    </>
  );
}

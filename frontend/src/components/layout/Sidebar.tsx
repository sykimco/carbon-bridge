import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';

import styles from './Sidebar.module.css';

const navGroups = [
  [
    { path: '/dashboard', match: '/dashboard', label: '대시보드' },
    { path: '/market', match: '/market', label: '거래 마켓' },
    { path: '/my/listings', match: '/my/listings', label: '내 거래 관리' },
    { path: '/negotiations', match: '/negotiations', label: '거래 협의' },
    { path: '/trades', match: '/trades', label: '거래 내역' },
  ],
  [
    { path: '/company', match: '/company', label: '기업 정보' },
    { path: '/support/guide', match: '/support', label: '고객지원' },
  ],
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMenu: () => void;
}

export function Sidebar({ mobileOpen, onCloseMenu }: SidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const isActive = (match: string) => pathname === match || pathname.startsWith(`${match}/`);

  return (
    <>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ''}`}>
        <Link className={styles.brand} to="/dashboard" onClick={onCloseMenu}>
          Carbon Bridge
        </Link>
        <nav className={styles.nav} aria-label="주 메뉴">
          {navGroups.map((items) => (
            <div className={styles.group} key={items[0].path}>
              {items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`${styles.navItem} ${isActive(item.match) ? styles.active : ''}`}
                  aria-current={isActive(item.match) ? 'page' : undefined}
                  onClick={onCloseMenu}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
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

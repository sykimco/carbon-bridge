import type { ReactNode } from 'react';
import { ArrowLeftToLine, ArrowRightToLine, LogOut, type LucideIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';

import { useSidebarFolded } from './useSidebarFolded';

import styles from './Sidebar.module.css';

export interface SidebarItem {
  path: string;
  /** 현재 메뉴인지 볼 때 쓰는 경로. 없으면 path를 쓴다. */
  match?: string;
  label: string;
  icon: LucideIcon;
}

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMenu: () => void;
}

interface SidebarFrameProps extends SidebarProps {
  homePath: string;
  menuLabel: string;
  groups: SidebarItem[][];
  role?: ReactNode;
}

/** 사용자·관리자 사이드바가 함께 쓰는 틀. 접으면 아이콘만 남고 메뉴 이름은 말풍선으로 보인다. */
export function SidebarFrame({
  mobileOpen,
  onCloseMenu,
  homePath,
  menuLabel,
  groups,
  role,
}: SidebarFrameProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const [folded, toggleFolded] = useSidebarFolded();
  const FoldIcon = folded ? ArrowRightToLine : ArrowLeftToLine;
  const isActive = ({ path, match = path }: SidebarItem) =>
    pathname === match || pathname.startsWith(`${match}/`);

  return (
    <>
      <aside
        className={`${styles.sidebar} ${folded ? styles.folded : ''} ${mobileOpen ? styles.mobileOpen : ''}`}
      >
        <div className={styles.head}>
          <Link
            className={styles.brand}
            to={homePath}
            onClick={onCloseMenu}
            aria-label="Carbon Bridge 대시보드"
          >
            <span className={styles.fullName}>Carbon Bridge</span>
            <span className={styles.shortName}>CB</span>
            {role}
          </Link>
          <button
            type="button"
            className={styles.foldButton}
            onClick={toggleFolded}
            aria-expanded={!folded}
          >
            <FoldIcon size={20} aria-hidden="true" />
            <span className={styles.tip}>{folded ? '메뉴 펼치기' : '메뉴 접기'}</span>
          </button>
        </div>
        <nav className={styles.nav} aria-label={menuLabel}>
          {groups.map((items) => (
            <div className={styles.group} key={items[0].path}>
              {items.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`${styles.navItem} ${isActive(item) ? styles.active : ''}`}
                  aria-current={isActive(item) ? 'page' : undefined}
                  onClick={onCloseMenu}
                >
                  <item.icon className={styles.icon} size={20} aria-hidden="true" />
                  <span className={styles.label}>{item.label}</span>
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
            <LogOut className={styles.icon} size={20} aria-hidden="true" />
            <span className={styles.label}>로그아웃</span>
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

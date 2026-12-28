import { useEffect, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import type { NavItem } from './navigation';

import styles from './MainHeader.module.css';

interface MainHeaderProps {
  homePath: string;
  menuLabel: string;
  items: NavItem[];
  /** 로고 옆에 붙는 구분. 관리자 화면에서만 쓴다. */
  role?: string;
  /** 오른쪽 끝의 알림과 계정 메뉴 */
  children: ReactNode;
}

/** 사용자·관리자 화면이 함께 쓰는 위쪽 메뉴. 좁은 화면에서는 메뉴 버튼으로 펼친다. */
export function MainHeader({ homePath, menuLabel, items, role, children }: MainHeaderProps) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const isActive = ({ path, match = path }: NavItem) =>
    pathname === match || pathname.startsWith(`${match}/`);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={styles.header}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <div className={styles.inner}>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="main-menu"
          aria-label={open ? '메뉴 닫기' : '메뉴 열기'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>
        <Link className={styles.brand} to={homePath}>
          Carbon Bridge
          {role && <small>{role}</small>}
        </Link>
        <nav
          id="main-menu"
          className={`${styles.nav} ${open ? styles.open : ''}`}
          aria-label={menuLabel}
        >
          {items.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive(item) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.tools}>{children}</div>
      </div>
    </header>
  );
}

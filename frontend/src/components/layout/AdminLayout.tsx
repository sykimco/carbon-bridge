import { useEffect, useState, type CSSProperties } from 'react';
import { ListFilter } from 'lucide-react';
import { Outlet } from 'react-router-dom';

import { useAuth } from '../../app/AuthContext';
import { AdminSidebar } from './AdminSidebar';

import shellStyles from './AppShell.module.css';
import styles from './AdminLayout.module.css';

export function AdminLayout() {
  const { previewRole } = useAuth();
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const scale = viewport.width < 1067 ? 1 : Math.min(viewport.width / 1067, 1.75);
  const shellStyle = {
    zoom: scale,
    '--shell-height': `${viewport.height / scale}px`,
  } as CSSProperties;

  return (
    <div className={shellStyles.shell} style={shellStyle}>
      <AdminSidebar mobileOpen={mobileOpen} onCloseMenu={() => setMobileOpen(false)} />
      <div className={shellStyles.mainArea}>
        <header className={styles.header}>
          <button
            className={styles.menuButton}
            onClick={() => setMobileOpen(true)}
            aria-label="관리자 메뉴 열기"
          >
            <ListFilter size={18} />
          </button>
          <span>Workspace</span>
          <b>/</b>
          <strong>관리자</strong>
          {import.meta.env.DEV && previewRole === 'ADMIN' && (
            <small>개발용 미리보기 · 인증되지 않음</small>
          )}
        </header>
        <main className={shellStyles.content}>
          <Outlet />
        </main>
        <footer className={shellStyles.footer}>
          <span>© 2026 Carbon Bridge · 관리자 워크스페이스</span>
          <span>서비스 프로토타입</span>
        </footer>
      </div>
    </div>
  );
}

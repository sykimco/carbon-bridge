import { useEffect, useState, type CSSProperties } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { DEMO_COMPANY } from '../../shared/negotiationParticipants';

import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

import styles from './AppShell.module.css';

export function AppShell() {
  const { pathname } = useLocation();
  const { setPreviewCompany } = usePrototype();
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

  useEffect(() => {
    if (!pathname.startsWith('/negotiations')) setPreviewCompany(DEMO_COMPANY);
  }, [pathname]);

  const scale = viewport.width < 1067 ? 1 : Math.min(viewport.width / 1067, 1.75);
  const shellStyle = {
    zoom: scale,
    '--shell-scale': scale,
    '--shell-height': `${viewport.height / scale}px`,
  } as CSSProperties;

  return (
    <div className={styles.shell} style={shellStyle}>
      <Sidebar mobileOpen={mobileOpen} onCloseMenu={() => setMobileOpen(false)} />
      <div className={styles.mainArea}>
        <TopBar onOpenMenu={() => setMobileOpen(true)} />
        <main className={styles.content}>
          <Outlet />
        </main>
        <footer className={styles.footer}>
          <span>© 2026 Carbon Bridge · 서비스 프로토타입</span>
          <span>조건 합의는 실제 계약·배출권 이전·대금 지급을 의미하지 않습니다.</span>
        </footer>
      </div>
    </div>
  );
}

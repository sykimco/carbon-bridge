import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

import styles from './AppShell.module.css';

interface AppShellProps {
  path: string;
  navigate: (path: string) => void;
  children: ReactNode;
}

export function AppShell({ path, navigate, children }: AppShellProps) {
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
    <div className={styles.shell} style={shellStyle}>
      <Sidebar
        path={path}
        navigate={navigate}
        mobileOpen={mobileOpen}
        onCloseMenu={() => setMobileOpen(false)}
      />
      <div className={styles.mainArea}>
        <TopBar path={path} navigate={navigate} onOpenMenu={() => setMobileOpen(true)} />
        <main className={styles.content}>{children}</main>
        <footer className={styles.footer}>
          <span>© 2026 Carbon Bridge · 서비스 프로토타입</span>
          <span>조건 합의는 실제 계약·배출권 이전·대금 지급을 의미하지 않습니다.</span>
        </footer>
      </div>
    </div>
  );
}

import { Outlet } from 'react-router-dom';

import { AccountMenu } from './AccountMenu';
import { MainHeader } from './MainHeader';
import { adminNavigation } from './navigation';
import { useShellStyle } from './useShellStyle';

import styles from './AppShell.module.css';

export function AdminLayout() {
  const shellStyle = useShellStyle();

  return (
    <div className={styles.shell} style={shellStyle}>
      <MainHeader
        homePath="/admin/dashboard"
        menuLabel="관리자 메뉴"
        items={adminNavigation}
        role="관리자"
      >
        <AccountMenu name="관리자" />
      </MainHeader>
      <main className={styles.content}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <div>
          <span>© 2026 Carbon Bridge · 관리자</span>
          <span>서비스 프로토타입</span>
        </div>
      </footer>
    </div>
  );
}

import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { useMyCompany } from '../../features/company/companyQueries';
import { DEMO_COMPANY } from '../../shared/negotiationParticipants';

import { AccountMenu } from './AccountMenu';
import { MainHeader } from './MainHeader';
import { userNavigation } from './navigation';
import { NotificationMenu } from './NotificationMenu';
import { PriceStrip } from './PriceStrip';
import { useShellStyle } from './useShellStyle';

import styles from './AppShell.module.css';

export function AppShell() {
  const { pathname } = useLocation();
  const { setPreviewCompany } = usePrototype();
  const { data: company, isPending, isError } = useMyCompany();
  const shellStyle = useShellStyle();

  useEffect(() => {
    if (!pathname.startsWith('/negotiations')) setPreviewCompany(DEMO_COMPANY);
  }, [pathname]);

  const managerName = isPending
    ? '불러오는 중...'
    : isError
      ? '조회 실패'
      : company.managerName || '담당자 미등록';

  return (
    <div className={styles.shell} style={shellStyle}>
      <MainHeader homePath="/dashboard" menuLabel="주 메뉴" items={userNavigation}>
        <NotificationMenu />
        <AccountMenu name={managerName} detail={company?.companyName} companyPath="/company" />
      </MainHeader>
      <PriceStrip />
      <main className={styles.content}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <div>
          <span>© 2026 Carbon Bridge · 서비스 프로토타입</span>
          <span>조건 합의는 실제 계약·배출권 이전·대금 지급을 의미하지 않습니다.</span>
        </div>
      </footer>
    </div>
  );
}

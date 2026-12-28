import { Link, useLocation } from 'react-router-dom';

import { NoticeList, SupportFaq, SupportInquiries } from './components/SupportLists';
import { SupportGuide } from './components/SupportSections';

import styles from './SupportPage.module.css';

const tabs = [
  { path: '/support/guide', label: '이용 안내' },
  { path: '/support/faq', label: '자주 묻는 질문' },
  { path: '/support/notices', label: '공지사항' },
  { path: '/support/inquiries', label: '내 문의' },
];

export function SupportPage() {
  const { pathname } = useLocation();

  return (
    <>
      <div className={`u-page ${styles.page}`}>
        <header className="u-page-heading">
          <h1 className="u-page-title">고객지원</h1>
          <Link className={styles.write} to="/support/inquiries/new">
            문의하기
          </Link>
        </header>
        <div className={styles.card}>
          <nav className={`u-tabs ${styles.tabs}`} aria-label="고객지원 메뉴">
            {tabs.map((tab) => (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={pathname === tab.path ? 'page' : undefined}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          {pathname === '/support/faq' && <SupportFaq />}
          {pathname === '/support/notices' && <NoticeList basePath="/support/notices" />}
          {pathname === '/support/inquiries' && <SupportInquiries />}
        </div>
      </div>
      {pathname === '/support/guide' && <SupportGuide />}
    </>
  );
}

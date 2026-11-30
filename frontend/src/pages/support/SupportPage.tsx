import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Button } from '../../components/ui/Button';
import { PageHeading } from '../../components/ui/PageHeading';
import {
  SupportFaq,
  SupportGuide,
  SupportInquiries,
  SupportNotices,
} from './components/SupportSections';

import styles from './SupportPage.module.css';

const tabs = [
  { path: '/support/guide', label: '이용 안내' },
  { path: '/support/faq', label: 'FAQ' },
  { path: '/support/notices', label: '공지사항' },
  { path: '/support/inquiries', label: '내 문의' },
];

export function SupportPage() {
  const { pathname: section } = useLocation();
  const navigate = useNavigate();
  const { inquiries } = usePrototype();
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      <PageHeading
        eyebrow="SUPPORT"
        title="고객지원"
        description="서비스 이용 방법과 공지사항, 문의 내역을 확인하세요."
        action={
          section.startsWith('/support/inquiries') ? (
            <Button onClick={() => navigate('/support/inquiries/new')}>
              <Plus size={13} /> 문의 작성
            </Button>
          ) : undefined
        }
      />
      <div className={styles.tabs}>
        {tabs.map((tab) => (
          <button
            key={tab.path}
            className={section.startsWith(tab.path) ? styles.active : ''}
            onClick={() => navigate(tab.path)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {section === '/support/guide' && <SupportGuide />}
      {section === '/support/faq' && (
        <SupportFaq query={query} setQuery={setQuery} openFaq={openFaq} setOpenFaq={setOpenFaq} />
      )}
      {section.startsWith('/support/notices') && <SupportNotices />}
      {section.startsWith('/support/inquiries') && (
        <SupportInquiries section={section} inquiries={inquiries} />
      )}
    </>
  );
}

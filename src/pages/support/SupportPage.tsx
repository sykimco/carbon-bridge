import { useState } from 'react';
import { Plus } from 'lucide-react';

import { Button, PageHeading } from '../../components/ui/Ui';
import {
  SupportFaq,
  SupportGuide,
  SupportInquiries,
  SupportNotices,
} from './components/SupportSections';
import { loadInquiries } from './supportData';

import styles from './SupportPage.module.css';

const tabs = [
  { path: '/support/guide', label: '이용 안내' },
  { path: '/support/faq', label: 'FAQ' },
  { path: '/support/notices', label: '공지사항' },
  { path: '/support/inquiries', label: '내 문의' },
];

interface SupportPageProps {
  section: string;
  navigate: (path: string) => void;
}

export function SupportPage({ section, navigate }: SupportPageProps) {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [inquiries] = useState(loadInquiries);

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
      {section === '/support/guide' && <SupportGuide navigate={navigate} />}
      {section === '/support/faq' && (
        <SupportFaq query={query} setQuery={setQuery} openFaq={openFaq} setOpenFaq={setOpenFaq} />
      )}
      {section.startsWith('/support/notices') && (
        <SupportNotices section={section} navigate={navigate} />
      )}
      {section.startsWith('/support/inquiries') && (
        <SupportInquiries section={section} navigate={navigate} inquiries={inquiries} />
      )}
    </>
  );
}

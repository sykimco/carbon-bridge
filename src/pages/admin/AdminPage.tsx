import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

import { usePrototype } from '../../app/PrototypeContext';
import { Button, PageHeading } from '../../components/ui/Ui';
import { AdminCompaniesSection } from './components/AdminCompaniesSection';
import { AdminDashboardSection } from './components/AdminDashboardSection';
import { AdminInquiriesSection } from './components/AdminInquiriesSection';
import { AdminListingsSection } from './components/AdminListingsSection';
import { AdminNoticesSection } from './components/AdminNoticesSection';

import styles from './AdminPage.module.css';

const navigationItems = [
  { path: '/admin/dashboard', label: '대시보드' },
  { path: '/admin/companies', label: '기업 관리' },
  { path: '/admin/listings', label: '게시물 관리' },
  { path: '/admin/inquiries', label: '문의 관리' },
  { path: '/admin/notices', label: '공지 관리' },
];

interface AdminPageProps {
  path: string;
  navigate: (path: string) => void;
}

export default function AdminPage({ path, navigate }: AdminPageProps) {
  const { listings, updateListing } = usePrototype();
  const [approved, setApproved] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [newNotice, setNewNotice] = useState('');
  const [extraNotices, setExtraNotices] = useState<string[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | null>(null);
  const section = path.split('/')[2] || 'dashboard';

  return (
    <>
      <PageHeading
        eyebrow="ADMIN CONSOLE"
        title="관리자 워크스페이스"
        description="기업 인증과 거래 게시물, 고객 문의를 관리하는 데모 화면입니다."
        action={
          <Button variant="secondary" onClick={() => navigate('/dashboard')}>
            기업 화면으로 돌아가기 <ArrowRight size={12} />
          </Button>
        }
      />
      <div className={styles.tabs}>
        {navigationItems.map((item) => (
          <button
            key={item.path}
            className={path === item.path ? styles.active : ''}
            onClick={() => navigate(item.path)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === 'dashboard' && (
        <AdminDashboardSection
          listings={listings}
          approved={approved}
          answered={answered}
          setSelectedCompany={setSelectedCompany}
          navigate={navigate}
        />
      )}
      {section === 'companies' && (
        <AdminCompaniesSection
          approved={approved}
          setApproved={setApproved}
          selectedCompany={selectedCompany}
          setSelectedCompany={setSelectedCompany}
        />
      )}
      {section === 'listings' && (
        <AdminListingsSection
          listings={listings}
          hidden={hidden}
          setHidden={setHidden}
          updateListing={updateListing}
        />
      )}
      {section === 'inquiries' && (
        <AdminInquiriesSection answered={answered} setAnswered={setAnswered} />
      )}
      {section === 'notices' && (
        <AdminNoticesSection
          newNotice={newNotice}
          setNewNotice={setNewNotice}
          extraNotices={extraNotices}
          setExtraNotices={setExtraNotices}
        />
      )}
    </>
  );
}

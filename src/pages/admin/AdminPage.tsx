import { useState } from 'react';
import { useLocation } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { PageHeading } from '../../components/ui/Ui';
import { AdminCompaniesSection } from './components/AdminCompaniesSection';
import { AdminDashboardSection } from './components/AdminDashboardSection';
import { AdminInquiriesSection } from './components/AdminInquiriesSection';
import { AdminListingsSection } from './components/AdminListingsSection';
import { AdminNoticesSection, type Notice } from './components/AdminNoticesSection';

export default function AdminPage() {
  const { pathname: path } = useLocation();
  const { listings, updateListing } = usePrototype();
  const [approved, setApproved] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [extraNotices, setExtraNotices] = useState<Notice[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | null>(null);
  const section = path.split('/')[2] || 'dashboard';

  return (
    <>
      <PageHeading
        eyebrow="ADMIN CONSOLE"
        title="관리자 워크스페이스"
        description="기업 인증과 거래 게시물, 고객 문의를 관리하는 데모 화면입니다."
      />
      {section === 'dashboard' && (
        <AdminDashboardSection
          listings={listings}
          approved={approved}
          answered={answered}
          setSelectedCompany={setSelectedCompany}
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
          newNoticeTitle={newNoticeTitle}
          setNewNoticeTitle={setNewNoticeTitle}
          newNoticeContent={newNoticeContent}
          setNewNoticeContent={setNewNoticeContent}
          extraNotices={extraNotices}
          setExtraNotices={setExtraNotices}
        />
      )}
    </>
  );
}

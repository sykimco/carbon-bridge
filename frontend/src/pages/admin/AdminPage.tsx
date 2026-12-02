import { useState } from 'react';
import { useLocation } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { PageHeading } from '../../components/ui/PageHeading';
import { AdminCompaniesSection } from './components/AdminCompaniesSection';
import { AdminDashboardSection } from './components/AdminDashboardSection';
import { AdminInquiriesSection } from './components/AdminInquiriesSection';
import { AdminListingsSection } from './components/AdminListingsSection';
import { AdminNoticesSection } from './components/AdminNoticesSection';
import { AdminReportsSection } from './components/AdminReportsSection';

export default function AdminPage() {
  const { pathname: path } = useLocation();
  const { listings, inquiries } = usePrototype();
  const [approved, setApproved] = useState<number[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | null>(null);
  const section = path.split('/')[2] || 'dashboard';

  return (
    <>
      <PageHeading
        eyebrow="ADMIN CONSOLE"
        title="관리자 워크스페이스"
      />
      {section === 'dashboard' && (
        <AdminDashboardSection
          listings={listings}
          approved={approved}
          inquiries={inquiries}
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
      {section === 'listings' && <AdminListingsSection />}
      {section === 'inquiries' && <AdminInquiriesSection />}
      {section === 'notices' && <AdminNoticesSection />}
      {section === 'reports' && <AdminReportsSection/>}
    </>
  );
}

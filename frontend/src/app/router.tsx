import { useEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { AdminLayout } from '../components/layout/AdminLayout';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { AdminCompaniesPage } from '../pages/admin/AdminCompaniesPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminInquiriesPage } from '../pages/admin/AdminInquiriesPage';
import { AdminInquiryDetailPage } from '../pages/admin/AdminInquiryDetailPage';
import { AdminListingDetailPage } from '../pages/admin/AdminListingDetailPage';
import { AdminListingsPage } from '../pages/admin/AdminListingsPage';
import { AdminNoticeDetailPage } from '../pages/admin/AdminNoticeDetailPage';
import { AdminNoticeFormPage } from '../pages/admin/AdminNoticeFormPage';
import { AdminNoticesPage } from '../pages/admin/AdminNoticesPage';
import { AdminReportDetailPage } from '../pages/admin/AdminReportDetailPage';
import { AdminAppealsPage } from '../pages/admin/AdminAppealsPage';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage';
import { AdminReportStatusPage } from '../pages/admin/AdminReportStatusPage';
import AuthPage from '../pages/auth/AuthPage';
import { CompanyPage } from '../pages/company/CompanyPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import MyListingsPage from '../pages/listings/MyListingsPage';
import { ListingDetailPage } from '../pages/market/ListingDetailPage';
import { ListingFormPage } from '../pages/market/ListingFormPage';
import { MarketPage } from '../pages/market/MarketPage';
import { NegotiationRoomPage } from '../pages/negotiations/NegotiationRoomPage';
import { NegotiationsPage } from '../pages/negotiations/NegotiationsPage';
import { InquiryFormPage } from '../pages/support/InquiryFormPage';
import { InquiryDetailPage } from '../pages/support/InquiryDetailPage';
import { NoticeDetailPage } from '../pages/support/NoticeDetailPage';
import { SupportPage } from '../pages/support/SupportPage';
import { TradeDetailPage } from '../pages/trades/TradeDetailPage';
import { TradesPage } from '../pages/trades/TradesPage';
import { ProtectedRoute } from './ProtectedRoute';

function RouteRoot() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return <Outlet />;
}

function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <EmptyState
      title="페이지를 찾을 수 없습니다"
      text="요청한 주소를 확인해 주세요."
      action={<Button onClick={() => navigate('/dashboard')}>대시보드로 이동</Button>}
    />
  );
}

export const router = createBrowserRouter([
  {
    element: <RouteRoot />,
    children: [
      { path: '/login', element: <AuthPage mode="login" /> },
      { path: '/register', element: <AuthPage mode="register" /> },
      {
        element: <ProtectedRoute role="COMPANY" />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <Navigate to="/dashboard" replace /> },
              { path: '/dashboard', element: <DashboardPage /> },
              { path: '/market', element: <MarketPage /> },
              { path: '/market/:id', element: <ListingDetailPage /> },
              { path: '/my/listings', element: <MyListingsPage /> },
              { path: '/my/listings/new', element: <ListingFormPage key="new" /> },
              { path: '/my/listings/:id/edit', element: <ListingFormPage key="edit" /> },
              { path: '/negotiations', element: <NegotiationsPage /> },
              { path: '/negotiations/:id', element: <NegotiationRoomPage /> },
              { path: '/trades', element: <TradesPage /> },
              { path: '/trades/:id', element: <TradeDetailPage /> },
              { path: '/company', element: <CompanyPage /> },
              { path: '/support/inquiries/new', element: <InquiryFormPage /> },
              { path: '/support/guide', element: <SupportPage /> },
              { path: '/support/faq', element: <SupportPage /> },
              { path: '/support/notices', element: <SupportPage /> },
              { path: '/support/notices/:id', element: <NoticeDetailPage /> },
              { path: '/support/inquiries', element: <SupportPage /> },
              { path: '/support/inquiries/:id', element: <InquiryDetailPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute role="ADMIN" />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <Navigate to="/admin/dashboard" replace /> },
              { path: 'dashboard', element: <AdminDashboardPage /> },
              { path: 'companies', element: <AdminCompaniesPage /> },
              { path: 'listings', element: <AdminListingsPage /> },
              { path: 'listings/:id', element: <AdminListingDetailPage /> },
              { path: 'inquiries', element: <AdminInquiriesPage /> },
              { path: 'inquiries/:id', element: <AdminInquiryDetailPage /> },
              { path: 'notices', element: <AdminNoticesPage /> },
              { path: 'notices/new', element: <AdminNoticeFormPage /> },
              { path: 'notices/:id', element: <AdminNoticeDetailPage /> },
              { path: 'notices/:id/edit', element: <AdminNoticeFormPage /> },
              { path: 'reports', element: <AdminReportStatusPage /> },
              { path: 'reports/list', element: <AdminReportsPage /> },
              { path: 'reports/appeals', element: <AdminAppealsPage /> },
              { path: 'reports/:id', element: <AdminReportDetailPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);

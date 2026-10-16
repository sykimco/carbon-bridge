import { PrototypeProvider } from './PrototypeContext';
import { useRoute } from './useRoute';
import { AppShell } from '../components/layout/AppShell';
import DashboardPage from '../pages/dashboard/DashboardPage';
import { MarketPage } from '../pages/market/MarketPage';
import { ListingDetailPage } from '../pages/market/ListingDetailPage';
import { ListingFormPage } from '../pages/market/ListingFormPage';
import MyListingsPage from '../pages/listings/MyListingsPage';
import { NegotiationsPage } from '../pages/negotiations/NegotiationsPage';
import { NegotiationRoomPage } from '../pages/negotiations/NegotiationRoomPage';
import { TradesPage } from '../pages/trades/TradesPage';
import { TradeDetailPage } from '../pages/trades/TradeDetailPage';
import { CompanyPage } from '../pages/company/CompanyPage';
import { VerificationPage } from '../pages/company/VerificationPage';
import { SupportPage } from '../pages/support/SupportPage';
import { InquiryFormPage } from '../pages/support/InquiryFormPage';
import AdminPage from '../pages/admin/AdminPage';
import AuthPage from '../pages/auth/AuthPage';
import { Button, EmptyState } from '../components/ui/Ui';

function Router() {
  const { path, navigate } = useRoute();
  if (path === '/login' || path === '/register')
    return <AuthPage mode={path === '/login' ? 'login' : 'register'} navigate={navigate} />;
  const numberAtEnd = Number(path.split('/').at(-1));
  let page: React.ReactNode;
  if (path === '/dashboard' || path === '/') page = <DashboardPage navigate={navigate} />;
  else if (path === '/market') page = <MarketPage navigate={navigate} />;
  else if (path.startsWith('/market/') && Number.isFinite(numberAtEnd))
    page = <ListingDetailPage id={numberAtEnd} navigate={navigate} />;
  else if (path === '/my/listings') page = <MyListingsPage navigate={navigate} />;
  else if (path === '/my/listings/new') page = <ListingFormPage navigate={navigate} />;
  else if (/^\/my\/listings\/\d+\/edit$/.test(path))
    page = <ListingFormPage id={Number(path.split('/')[3])} navigate={navigate} />;
  else if (path === '/negotiations') page = <NegotiationsPage navigate={navigate} />;
  else if (path.startsWith('/negotiations/') && Number.isFinite(numberAtEnd))
    page = <NegotiationRoomPage id={numberAtEnd} navigate={navigate} />;
  else if (path === '/trades') page = <TradesPage navigate={navigate} />;
  else if (path.startsWith('/trades/') && Number.isFinite(numberAtEnd))
    page = <TradeDetailPage id={numberAtEnd} navigate={navigate} />;
  else if (path === '/company') page = <CompanyPage navigate={navigate} />;
  else if (path === '/company/verification') page = <VerificationPage />;
  else if (path === '/support/inquiries/new') page = <InquiryFormPage navigate={navigate} />;
  else if (path.startsWith('/support/')) page = <SupportPage section={path} navigate={navigate} />;
  else if (path.startsWith('/admin/')) page = <AdminPage path={path} navigate={navigate} />;
  else
    page = (
      <EmptyState
        title="페이지를 찾을 수 없습니다"
        text="요청한 주소를 확인해 주세요."
        action={<Button onClick={() => navigate('/dashboard')}>대시보드로 이동</Button>}
      />
    );
  return (
    <AppShell path={path} navigate={navigate}>
      {page}
    </AppShell>
  );
}
export default function App() {
  return (
    <PrototypeProvider>
      <Router />
    </PrototypeProvider>
  );
}

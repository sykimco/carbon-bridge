import {
  ChevronDown,
  CircleHelp,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  ReceiptText,
  Search,
  ShieldCheck,
  SquareChartGantt,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';
import { usePrototype } from '../../app/PrototypeContext';
import { DEMO_COMPANY, getNegotiationParticipants } from '../../shared/negotiationParticipants';

import styles from './Sidebar.module.css';
const navGroups = [
  {
    label: '워크스페이스',
    items: [
      { path: '/dashboard', label: '대시보드', icon: LayoutDashboard },
      { path: '/market', label: '거래 마켓', icon: Search },
      { path: '/my/listings', label: '내 거래 관리', icon: SquareChartGantt },
      { path: '/negotiations', label: '거래 협의', icon: MessagesSquare },
      { path: '/trades', label: '거래 내역', icon: ReceiptText },
    ],
  },
  {
    label: '관리',
    items: [
      { path: '/company', label: '기업 정보', icon: CircleUserRound },
      { path: '/company/verification', label: '인증·증빙', icon: ShieldCheck },
      { path: '/support/guide', label: '고객지원', icon: CircleHelp },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMenu: () => void;
}

export function Sidebar({ mobileOpen, onCloseMenu }: SidebarProps) {
  const { pathname: path } = useLocation();
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const { negotiations, listings } = usePrototype();
  const incomingRequestCount = negotiations.filter((room) => {
    if (room.status !== '요청 대기') return false;
    const listing = listings.find((item) => item.id === room.listingId);
    return listing && getNegotiationParticipants(room, listing).recipient === DEMO_COMPANY;
  }).length;
  const select = (next: string) => {
    navigate(next);
    onCloseMenu();
  };
  const active = (item: string) =>
    path === item || (item !== '/dashboard' && path.startsWith(item + '/'));

  return (
    <>
      <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ''}`}>
        <button
          className={styles.brand}
          onClick={() => select('/dashboard')}
          aria-label="Carbon Bridge 대시보드"
        >
          <span className={styles.brandMark}>
            C<span>B</span>
          </span>
          <span>
            <strong>Carbon Bridge</strong>
            <small>거래 워크스페이스</small>
          </span>
        </button>
        <div className={styles.workspace}>
          <span className={styles.workspaceAvatar}>탄</span>
          <span>
            <strong>탄소브릿지 데모기업</strong>
            <small>기업 인증 완료</small>
          </span>
          <ChevronDown size={13} />
        </div>
        <nav className={styles.nav} aria-label="주 메뉴">
          {navGroups.map((group) => (
            <div className={styles.group} key={group.label}>
              <div className={styles.groupLabel}>{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.path}
                  className={`${styles.navItem} ${active(item.path) ? styles.active : ''}`}
                  onClick={() => select(item.path)}
                >
                  <item.icon size={15} strokeWidth={1.7} />
                  <span>{item.label}</span>
                  {item.path === '/negotiations' && incomingRequestCount > 0 && (
                    <i>{incomingRequestCount}</i>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <button
            className={styles.navItem}
            onClick={() => logoutMutation.mutate(undefined, { onSuccess: () => select('/login') })}
            disabled={logoutMutation.isPending}
          >
            <LogOut size={15} strokeWidth={1.7} />
            <span>로그아웃</span>
          </button>
          {logoutMutation.isError && <p role="alert">로그아웃에 실패했습니다. 다시 시도해 주세요.</p>}
          <div className={styles.demoNote}>
            INTERACTIVE PROTOTYPE <span>v0.1</span>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className={styles.mobileScrim}
          onClick={() => onCloseMenu()}
          aria-label="메뉴 닫기"
        />
      )}
    </>
  );
}

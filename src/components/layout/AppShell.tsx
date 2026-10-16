import { useEffect, useState } from 'react';
import { Bell, ChevronDown, CircleHelp, CircleUserRound, LayoutDashboard, ListFilter, MessagesSquare, ReceiptText, Search, Settings2, ShieldCheck, SquareChartGantt, X } from 'lucide-react';
import { usePrototype } from '../../app/PrototypeContext';
import styles from './AppShell.module.css';

type Props = { path: string; navigate: (path: string) => void; children: React.ReactNode };
const navGroups = [
  { label: '워크스페이스', items: [{ path: '/dashboard', label: '대시보드', icon: LayoutDashboard }, { path: '/market', label: '거래 마켓', icon: Search }, { path: '/my/listings', label: '내 거래 관리', icon: SquareChartGantt }, { path: '/negotiations', label: '거래 협의', icon: MessagesSquare }, { path: '/trades', label: '거래 내역', icon: ReceiptText }] },
  { label: '관리', items: [{ path: '/company', label: '기업 정보', icon: CircleUserRound }, { path: '/company/verification', label: '인증·증빙', icon: ShieldCheck }, { path: '/support/guide', label: '고객지원', icon: CircleHelp }] },
];

export function AppShell({ path, navigate, children }: Props) {
  const { notifications, clearNotifications } = usePrototype();
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const scale = viewport.width < 1067 ? 1 : Math.min(viewport.width / 1067, 1.75);
  const shellStyle = { zoom: scale, '--shell-height': `${viewport.height / scale}px` } as React.CSSProperties;
  const select = (next: string) => { navigate(next); setMobileOpen(false); };
  const active = (item: string) => path === item || (item !== '/dashboard' && path.startsWith(item + '/'));
  return <div className={styles.shell} style={shellStyle}>
    <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ''}`}>
      <button className={styles.brand} onClick={() => select('/dashboard')} aria-label="Carbon Bridge 대시보드"><span className={styles.brandMark}>C<span>B</span></span><span><strong>Carbon Bridge</strong><small>거래 워크스페이스</small></span></button>
      <div className={styles.workspace}><span className={styles.workspaceAvatar}>탄</span><span><strong>탄소브릿지 데모기업</strong><small>기업 인증 완료</small></span><ChevronDown size={13} /></div>
      <nav className={styles.nav} aria-label="주 메뉴">{navGroups.map(group => <div className={styles.group} key={group.label}><div className={styles.groupLabel}>{group.label}</div>{group.items.map(item => <button key={item.path} className={`${styles.navItem} ${active(item.path) ? styles.active : ''}`} onClick={() => select(item.path)}><item.icon size={15} strokeWidth={1.7} /><span>{item.label}</span>{item.path === '/negotiations' && <i>2</i>}</button>)}</div>)}</nav>
      <div className={styles.sidebarBottom}><button className={styles.navItem} onClick={() => select('/admin/dashboard')}><Settings2 size={15} strokeWidth={1.7} /><span>관리자 화면</span></button><button className={styles.navItem} onClick={() => select('/login')}><CircleUserRound size={15} strokeWidth={1.7} /><span>로그인 화면</span></button><div className={styles.demoNote}>INTERACTIVE PROTOTYPE <span>v0.1</span></div></div>
    </aside>
    {mobileOpen && <button className={styles.mobileScrim} onClick={() => setMobileOpen(false)} aria-label="메뉴 닫기" />}
    <div className={styles.mainArea}>
      <header className={styles.header}><div className={styles.crumb}><button className={styles.menuButton} onClick={() => setMobileOpen(true)}><ListFilter size={18} /></button><span>Workspace</span><b>/</b><strong>{path.startsWith('/admin') ? '관리자' : path.startsWith('/market') ? '거래 마켓' : path.startsWith('/negotiations') ? '거래 협의' : path.startsWith('/trades') ? '거래 내역' : path.startsWith('/my') ? '내 거래 관리' : path.startsWith('/company') ? '기업 정보' : path.startsWith('/support') ? '고객지원' : '대시보드'}</strong></div><div className={styles.headerTools}><form className={styles.topSearch} onSubmit={e => { e.preventDefault(); navigate(`/market?q=${encodeURIComponent(search)}`); window.dispatchEvent(new CustomEvent('carbonbridge-search', { detail: search })); }}><Search size={13} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="거래 매물 검색..." aria-label="거래 매물 검색" /><kbd>↵</kbd></form><div className={styles.notificationWrap}><button className={styles.iconButton} onClick={() => setShowNotifications(!showNotifications)} aria-label="알림"><Bell size={17} />{notifications.length > 0 && <em />}</button>{showNotifications && <div className={styles.notificationPanel}><div className={styles.panelTitle}><strong>알림</strong><button onClick={() => setShowNotifications(false)} aria-label="닫기"><X size={14} /></button></div>{notifications.length ? notifications.map((item, index) => <p key={`${item}-${index}`}>{item}</p>) : <p>새 알림이 없습니다.</p>}<button className={styles.readAll} onClick={clearNotifications}>모두 읽음 처리</button></div>}</div><button className={styles.profile} onClick={() => select('/company')}><span>김</span><div><strong>김민준</strong><small>거래 담당자</small></div><ChevronDown size={12} /></button></div></header>
      <main className={styles.content}>{children}</main>
      <footer className={styles.footer}><span>© 2026 Carbon Bridge · 서비스 프로토타입</span><span>조건 합의는 실제 계약·배출권 이전·대금 지급을 의미하지 않습니다.</span></footer>
    </div>
  </div>;
}

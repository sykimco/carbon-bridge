import { useMemo, useState } from 'react';
import { useMyNegotiations } from '../../features/negotiations/negotiationQueries';
import {
  useRealtimeNotifications,
  type RealtimeNotification,
} from '../../features/notifications/useRealtimeNotifications';
import { Bell, ChevronDown, ListFilter, Search, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useMyCompany } from '../../features/company/companyQueries';
import styles from './TopBar.module.css';

interface TopBarProps {
  onOpenMenu: () => void;
}

export function TopBar({ onOpenMenu }: TopBarProps) {
  const { pathname: path } = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [search, setSearch] = useState('');

  const {data: company, isPending, isError} = useMyCompany();
  const { data: negotiations = [] } = useMyNegotiations(!!company);
  const [liveMessages, setLiveMessages] = useState<RealtimeNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());

  useRealtimeNotifications(!!company, path, (notification) => {
    setLiveMessages((previous) =>
      previous.some((item) => item.id === notification.id)
        ? previous
        : [notification, ...previous],
    );
  });

  const requestNotifications = useMemo(
    () =>
      negotiations
        .filter((room) => room.status === 'PENDING' && !room.requester)
        .map((room) => ({
          id: `request-${room.id}`,
          roomId: room.id,
          companyName: room.counterpartyCompanyName,
          text: '거래 협의를 요청했습니다.',
          createdAt: room.updatedAt,
        })),
    [negotiations],
  );

  const notifications = [...requestNotifications, ...liveMessages]
    .filter((item) => !readIds.has(item.id))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const clearNotifications = () => {
    setReadIds((previous) =>
      new Set([...previous, ...notifications.map((item) => item.id)]),
    );
  };

  const managerName = isPending 
        ? '불러오는 중...' 
        : isError 
          ? '조회 실패'
          : company?.managerName || '담당자 미등록';

  const managerInitial = company?.managerName?.charAt(0) || '담';

  return (
    <header className={styles.header}>
      <div className={styles.crumb}>
        <button className={styles.menuButton} onClick={() => onOpenMenu()}>
          <ListFilter size={18} />
        </button>
        <span>Workspace</span>
        <b>/</b>
        <strong>
          {path.startsWith('/admin')
            ? '관리자'
            : path.startsWith('/market')
              ? '거래 마켓'
              : path.startsWith('/negotiations')
                ? '거래 협의'
                : path.startsWith('/trades')
                  ? '거래 내역'
                  : path.startsWith('/my')
                    ? '내 거래 관리'
                    : path.startsWith('/company')
                      ? '기업 정보'
                      : path.startsWith('/support')
                        ? '고객지원'
                        : '대시보드'}
        </strong>
      </div>
      <div className={styles.headerTools}>
        <form
          className={styles.topSearch}
          onSubmit={(e) => {
            e.preventDefault();
            navigate(`/market?q=${encodeURIComponent(search)}`);
          }}
        >
          <Search size={13} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="거래 매물 검색..."
            aria-label="거래 매물 검색"
          />
          <kbd>↵</kbd>
        </form>
        <div className={styles.notificationWrap}>
          <button
            className={styles.iconButton}
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="알림"
          >
            <Bell size={17} />
            {notifications.length > 0 && <em />}
          </button>
          {showNotifications && (
            <div className={styles.notificationPanel}>
              <div className={styles.panelTitle}>
                <strong>알림</strong>
                <button onClick={() => setShowNotifications(false)} aria-label="닫기">
                  <X size={14} />
                </button>
              </div>
              {notifications.length ? (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    className={styles.notificationItem}
                    onClick={() => {
                      setReadIds((previous) => new Set(previous).add(item.id));
                      setShowNotifications(false);
                      navigate(
                        item.id.startsWith('request-')
                          ? '/negotiations'
                          : `/negotiations/${item.roomId}`,
                      );
                    }}
                  >
                    <strong>{item.companyName}</strong>
                    <span>{item.text}</span>
                  </button>
                ))
              ) : (
                <p>새 알림이 없습니다.</p>
              )}
              <button className={styles.readAll} onClick={clearNotifications}>
                모두 읽음 처리
              </button>
            </div>
          )}
        </div>
        <button className={styles.profile} onClick={() => navigate('/company')}>
          <span>{managerInitial}</span>
          <div>
            <strong>{managerName}</strong>
            <small>거래 담당자</small>
          </div>
          <ChevronDown size={12} />
        </button>
      </div>
    </header>
  );
}

import { useEffect, useState } from 'react';
import { useRealtimeNotifications } from '../../features/notifications/useRealtimeNotifications';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import type { NotificationItem } from '../../features/notifications/notificationApi';
import { Bell, ListFilter } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useMyCompany } from '../../features/company/companyQueries';
import styles from './TopBar.module.css';

function notificationTime(createdAt: string) {
  const date = new Date(createdAt);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })
    : date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}

interface TopBarProps {
  onOpenMenu: () => void;
}

export function TopBar({ onOpenMenu }: TopBarProps) {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchParams] = useSearchParams();
  const marketQuery = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(marketQuery);

  // 마켓에서 검색 조건을 지우면 위쪽 검색창도 함께 비운다.
  useEffect(() => setSearch(marketQuery), [marketQuery]);

  const {data: company, isPending, isError} = useMyCompany();
  const {
    data: notifications = [],
    isPending: notificationsPending,
    isError: notificationsError,
  } = useUnreadNotifications(!!company);
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  useRealtimeNotifications(!!company);

  function openNotification(item: NotificationItem) {
    if (item.type === 'INQUIRY_ANSWERED') {
      if (item.inquiryId === null) return;
      markOne.mutate(item.id, {
        onSuccess: () => {
          setShowNotifications(false);
          navigate(`/support/inquiries/${item.inquiryId}`);
        },
      });
      return;
    }

    if (item.type === 'NEGOTIATION_REQUEST') {
      markOne.mutate(item.id, {
        onSuccess: () => {
          setShowNotifications(false);
          navigate('/negotiations');
        },
      });
      return;
    }

    if (item.type === 'NEGOTIATION_ACCEPTED' || item.type === 'CONSENT_GIVEN' || item.type === 'AGREEMENT_COMPLETED') {
      markOne.mutate(item.id, {
        onSuccess: () => {
          setShowNotifications(false);
          navigate(`/negotiations/${item.roomId}`);
        },
      });
      return;
    }

    // 채팅 알림은 해당 방에서 메시지를 조회한 뒤 읽음 처리한다.
    setShowNotifications(false);
    navigate(`/negotiations/${item.roomId}`);
  }

  const managerName = isPending 
        ? '불러오는 중...' 
        : isError 
          ? '조회 실패'
          : company?.managerName || '담당자 미등록';

  const managerInitial = company?.managerName?.charAt(0) || '담';

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.menuButton}
        onClick={onOpenMenu}
        aria-label="메뉴 열기"
      >
        <ListFilter size={20} />
      </button>
      <form
        className={styles.search}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(search.trim() ? `/market?q=${encodeURIComponent(search.trim())}` : '/market');
        }}
      >
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="기업명, 매물 검색"
          aria-label="거래 매물 검색"
        />
      </form>
      <div className={styles.tools}>
        <div className={styles.notificationWrap}>
          <button
            type="button"
            className={styles.bell}
            onClick={() => setShowNotifications(!showNotifications)}
            aria-expanded={showNotifications}
            aria-label={notifications.length ? `알림, 새 알림 ${notifications.length}개` : '알림'}
          >
            <Bell size={20} strokeWidth={1.8} />
            {notifications.length > 0 && (
              <em>{notifications.length > 99 ? '99+' : notifications.length}</em>
            )}
          </button>
          {showNotifications && (
            <section className={styles.panel} aria-label="알림">
              <div className={styles.panelTitle}>
                <strong>알림</strong>
                <button
                  type="button"
                  disabled={markAll.isPending || notifications.length === 0}
                  onClick={() => markAll.mutate()}
                >
                  모두 읽음
                </button>
              </div>
              <div className={styles.panelList}>
                {(markOne.isError || markAll.isError) && (
                  <p role="alert">알림을 읽음 처리하지 못했습니다.</p>
                )}
                {notificationsPending ? (
                  <p>알림을 불러오는 중...</p>
                ) : notificationsError ? (
                  <p role="alert">알림을 불러오지 못했습니다.</p>
                ) : notifications.length ? (
                  notifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={styles.notification}
                      disabled={markOne.isPending}
                      onClick={() => openNotification(item)}
                    >
                      <span>
                        <strong>{item.companyName}</strong>
                        <time dateTime={item.createdAt}>{notificationTime(item.createdAt)}</time>
                      </span>
                      {item.text}
                    </button>
                  ))
                ) : (
                  <p>새 알림이 없습니다.</p>
                )}
              </div>
            </section>
          )}
        </div>
        <Link className={styles.profile} to="/company" aria-label={`기업 정보, ${managerName}`}>
          <span aria-hidden="true">{managerInitial}</span>
          <div>
            <strong>{managerName}</strong>
            <small>{company?.companyName}</small>
          </div>
        </Link>
      </div>
    </header>
  );
}

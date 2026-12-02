import { useState } from 'react';
import { useRealtimeNotifications } from '../../features/notifications/useRealtimeNotifications';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import type { NotificationItem } from '../../features/notifications/notificationApi';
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
              {notificationsPending ? (
                <p>알림을 불러오는 중...</p>
              ) : notificationsError ? (
                <p role="alert">알림을 불러오지 못했습니다.</p>
              ) : notifications.length ? (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    className={styles.notificationItem}
                    disabled={markOne.isPending}
                    onClick={() => openNotification(item)}
                  >
                    <strong>{item.companyName}</strong>
                    <span>{item.text}</span>
                  </button>
                ))
              ) : (
                <p>새 알림이 없습니다.</p>
              )}
              {(markOne.isError || markAll.isError) && (
                <p role="alert">알림을 읽음 처리하지 못했습니다.</p>
              )}
              <button
                className={styles.readAll}
                disabled={markAll.isPending || notifications.length === 0}
                onClick={() => markAll.mutate()}
              >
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

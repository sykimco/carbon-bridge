import { useRealtimeNotifications } from '../../features/notifications/useRealtimeNotifications';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import type { NotificationItem } from '../../features/notifications/notificationApi';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useMyCompany } from '../../features/company/companyQueries';
import { usePopover } from './usePopover';

import styles from './NotificationMenu.module.css';

function notificationTime(createdAt: string) {
  const date = new Date(createdAt);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })
    : date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}

export function NotificationMenu() {
  const navigate = useNavigate();
  const {
    open: showNotifications,
    setOpen: setShowNotifications,
    rootRef,
    buttonRef,
  } = usePopover();
  const { data: company } = useMyCompany();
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

    if (
      item.type === 'NEGOTIATION_ACCEPTED' ||
      item.type === 'CONSENT_GIVEN' ||
      item.type === 'AGREEMENT_COMPLETED'
    ) {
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

  return (
    <div ref={rootRef} className={styles.notificationWrap}>
      <button
        type="button"
        ref={buttonRef}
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
  );
}

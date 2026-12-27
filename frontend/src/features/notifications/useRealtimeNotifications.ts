import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import axios from 'axios';
import { noticeKeys } from '../notices/noticeQueries';
import { negotiationKeys } from '../negotiations/negotiationQueries';
import { inquiryKeys } from '../inquiries/inquiryQueries';
import type { NotificationItem } from './notificationApi';
import { notificationKeys } from './notificationQueries';

export function useRealtimeNotifications(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let client: Client | null = null;

    async function connect() {
      try {
        const { data: csrf } = await axios.get<{
          token: string;
          headerName: string;
        }>('/api/auth/csrf', { withCredentials: true });

        if (cancelled) return;

        client = new Client({
          brokerURL: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`,
          connectHeaders: { [csrf.headerName]: csrf.token },
          reconnectDelay: 5000,

          onConnect: () => {
            if (cancelled) return;

            client?.subscribe('/user/queue/notifications', (frame) => {
              const notification = JSON.parse(frame.body) as NotificationItem;

              void queryClient.invalidateQueries({
                queryKey: notificationKeys.unread,
              });

              if (notification.type === 'NEGOTIATION_REQUEST' || notification.type === 'NEGOTIATION_ACCEPTED' || notification.type === 'CONSENT_GIVEN' || notification.type === 'AGREEMENT_COMPLETED') {
                void queryClient.invalidateQueries({
                  queryKey: negotiationKeys.list,
                });
              }

              // 대시보드와 협의방이 보는 최신 제안·동의 상태를 갱신한다.
              if (
                notification.roomId !== null &&
                (notification.type === 'PROPOSAL_SUBMITTED' || notification.type === 'CONSENT_GIVEN')
              ) {
                void queryClient.invalidateQueries({
                  queryKey: [...negotiationKeys.all, notification.roomId],
                });
              }

              if (notification.type === 'INQUIRY_ANSWERED') {
                void queryClient.invalidateQueries({ queryKey: inquiryKeys.mine });
                if (notification.inquiryId !== null) {
                  void queryClient.invalidateQueries({
                    queryKey: inquiryKeys.detail(notification.inquiryId),
                  });
                }
              }

            });

            //접속 중 관리자가 공지를 바꾸면 목록 다시 조회
            client?.subscribe('/topic/notices', () => {
              void queryClient.invalidateQueries({ queryKey: noticeKeys.all });
            });

            // 재연결 중 놓친 알림과 협의 요청을 서버에서 복구한다.
            void queryClient.invalidateQueries({
              queryKey: notificationKeys.unread,
            });
            void queryClient.invalidateQueries({
              queryKey: negotiationKeys.list,
            });
            void queryClient.invalidateQueries({ queryKey: inquiryKeys.mine });
            void queryClient.invalidateQueries({ queryKey: ['inquiries', 'detail'] });

            //접속이 끊긴 사이 바뀐 공지 복구
            void queryClient.invalidateQueries({ queryKey: noticeKeys.all });
          },
        });

        client.activate();
      } catch {
        // 다음 화면 진입이나 새로고침 시 다시 연결할 수 있다.
      }
    }

    void connect();

    return () => {
      cancelled = true;
      void client?.deactivate();
    };
  }, [enabled, queryClient]);
}

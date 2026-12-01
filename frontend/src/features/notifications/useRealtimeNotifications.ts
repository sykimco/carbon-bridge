import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import axios from 'axios';

import { negotiationKeys } from '../negotiations/negotiationQueries';

export interface RealtimeNotification {
  id: string;
  type: 'NEGOTIATION_REQUEST' | 'CHAT_MESSAGE';
  roomId: number;
  companyName: string;
  text: string;
  createdAt: string;
}

export function useRealtimeNotifications(
  enabled: boolean,
  pathname: string,
  onNotification: (notification: RealtimeNotification) => void,
) {
  const queryClient = useQueryClient();
  const pathnameRef = useRef(pathname);
  const callbackRef = useRef(onNotification);

  useEffect(() => {
    pathnameRef.current = pathname;
    callbackRef.current = onNotification;
  }, [pathname, onNotification]);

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
              const notification = JSON.parse(
                frame.body,
              ) as RealtimeNotification;

              if (notification.type === 'NEGOTIATION_REQUEST') {
                void queryClient.invalidateQueries({
                  queryKey: negotiationKeys.list,
                });
                return;
              }

              // 내가 지금 이 채팅방을 보고 있다면 상단 알림은 띄우지 않는다.
              if (
                pathnameRef.current ===
                `/negotiations/${notification.roomId}`
              ) {
                return;
              }

              callbackRef.current(notification);
            });

            // 재연결 중 놓친 협의 요청은 DB 목록으로 복구한다.
            void queryClient.invalidateQueries({
              queryKey: negotiationKeys.list,
            });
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
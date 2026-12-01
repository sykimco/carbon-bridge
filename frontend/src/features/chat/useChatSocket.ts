import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import axios from 'axios';
import type { ChatMessage } from './chatApi';
import { chatKeys } from './chatQueries';

export function useChatSocket(roomId: number, enabled: boolean) {
  const queryClient = useQueryClient();
  const clientRef = useRef<Client | null>(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(false);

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
            setConnected(true);
            setConnectionError(false);

            client?.subscribe('/user/queue/chat', (frame) => {
              const message = JSON.parse(frame.body) as ChatMessage;
              if (message.negotiationId !== roomId) return;

              queryClient.setQueryData<ChatMessage[]>(
                chatKeys.messages(roomId),
                (previous = []) => {
                  if (previous.some((item) => item.id === message.id)) {
                    return previous;
                  }
                  return [...previous, message].sort((a, b) => a.id - b.id);
                },
              );
            });

            // 연결 직전에 도착한 메시지도 DB 조회로 보충한다.
            void queryClient.invalidateQueries({
              queryKey: chatKeys.messages(roomId),
            });
          },

          onWebSocketClose: () => setConnected(false),
          onWebSocketError: () => setConnectionError(true),
          onStompError: () => setConnectionError(true),
        });

        clientRef.current = client;
        client.activate();
      } catch {
        if (!cancelled) setConnectionError(true);
      }
    }

    void connect();

    return () => {
      cancelled = true;
      setConnected(false);
      clientRef.current = null;
      void client?.deactivate();
    };
  }, [roomId, enabled, queryClient]);

  function send(content: string): boolean {
    const trimmed = content.trim();
    if (!clientRef.current?.connected || !trimmed || trimmed.length > 2000) {
      return false;
    }

    clientRef.current.publish({
      destination: `/app/chat/${roomId}/send`,
      body: JSON.stringify({ content: trimmed }),
    });
    return true;
  }

  return { connected, connectionError, send };
}
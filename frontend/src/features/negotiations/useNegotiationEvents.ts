import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Client } from '@stomp/stompjs';
import axios from 'axios';
import { chatKeys } from '../chat/chatQueries';
import { negotiationKeys } from './negotiationQueries';
import { proposalKeys } from './proposalQueries';
import { consentKeys } from './consentQueries';

interface NegotiationEventMessage {
  type: 'PROPOSAL_SUBMITTED' | 'CONSENT_UPDATED' | 'AGREEMENT_COMPLETED';
  roomId: number;
  postId: number;
  actorCompanyId: number;
  proposalId: number | null;
}

export function useNegotiationEvents(
  roomId: number,
  postId: number | undefined,
  myCompanyId: number | undefined,
  onNewProposal: () => void,
  onAgreementCompleted: () => void,
  onOtherConsent: () => void,
) {
  const queryClient = useQueryClient();
  const callbackRef = useRef(onNewProposal);
  const agreementCallbackRef = useRef(onAgreementCompleted);
  const consentCallbackRef = useRef(onOtherConsent);

  useEffect(() => {
    callbackRef.current = onNewProposal;
    agreementCallbackRef.current = onAgreementCompleted;
    consentCallbackRef.current = onOtherConsent;
  }, [onNewProposal, onAgreementCompleted, onOtherConsent]);

  useEffect(() => {
    if (!postId || !myCompanyId) return;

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
            client?.subscribe('/user/queue/negotiations', (frame) => {
              const event = JSON.parse(frame.body) as NegotiationEventMessage;
              if (event.postId !== postId) return;

              void queryClient.invalidateQueries({ queryKey: negotiationKeys.list });
              void queryClient.invalidateQueries({ queryKey: ['listings'] });
              void queryClient.invalidateQueries({ queryKey: chatKeys.room(roomId) });
              void queryClient.invalidateQueries({ queryKey: proposalKeys.history(roomId) });
              void queryClient.invalidateQueries({ queryKey: consentKeys.state(roomId) });

              if (
                event.type === 'PROPOSAL_SUBMITTED' &&
                event.roomId === roomId &&
                event.actorCompanyId !== myCompanyId
              ) {
                callbackRef.current();
              }
              if (event.type === 'AGREEMENT_COMPLETED' && event.roomId === roomId) {
                agreementCallbackRef.current();
              }
              if (event.type === 'CONSENT_UPDATED' && event.roomId === roomId && event.actorCompanyId !== myCompanyId) {
                consentCallbackRef.current();
              }
            });

            // 연결이 끊긴 동안 놓친 변경을 REST로 다시 확인한다.
            void queryClient.invalidateQueries({ queryKey: chatKeys.room(roomId) });
            void queryClient.invalidateQueries({ queryKey: proposalKeys.history(roomId) });
            void queryClient.invalidateQueries({ queryKey: consentKeys.state(roomId) });
            void queryClient.invalidateQueries({ queryKey: negotiationKeys.list });
          },
        });
        client.activate();
      } catch {
        // 재진입 또는 새로고침 때 REST 조회로 상태를 복구한다.
      }
    }

    void connect();
    return () => {
      cancelled = true;
      void client?.deactivate();
    };
  }, [roomId, postId, myCompanyId, queryClient]);
}

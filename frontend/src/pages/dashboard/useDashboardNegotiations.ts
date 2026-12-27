import { useQueries } from '@tanstack/react-query';

import { getChatRoom } from '../../features/chat/chatApi';
import { chatKeys } from '../../features/chat/chatQueries';
import { getConsentState } from '../../features/negotiations/consentApi';
import { consentKeys } from '../../features/negotiations/consentQueries';
import type { NegotiationSummary } from '../../features/negotiations/negotiationApi';
import { useMyNegotiations } from '../../features/negotiations/negotiationQueries';
import { getProposals, type Proposal } from '../../features/negotiations/proposalApi';
import { proposalKeys } from '../../features/negotiations/proposalQueries';

export interface Terms {
  proposalId: number;
  quantity: number;
  unitPrice: number;
}

export interface ActiveNegotiation {
  summary: NegotiationSummary;
  sellerIsMe: boolean;
  listingQuantity: number;
  mine?: Terms;
  theirs?: Terms;
  termsMatch: boolean;
  myConsent: boolean;
}

export type PendingReply =
  | { kind: 'consent' | 'proposal'; negotiation: ActiveNegotiation }
  | { kind: 'request'; summary: NegotiationSummary };

export interface DashboardNegotiations {
  isPending: boolean;
  isError: boolean;
  activeCount: number;
  sentRequestCount: number;
  active: ActiveNegotiation[];
  replies: PendingReply[];
}

function latestTerms(proposals: Proposal[], isTarget: (proposal: Proposal) => boolean) {
  const latest = proposals.filter(isTarget).at(-1);
  return (
    latest && {
      proposalId: latest.id,
      quantity: latest.quantity,
      unitPrice: Number(latest.unitPrice),
    }
  );
}

/** 상대가 마지막으로 움직여 내가 답할 차례인 협의를 고른다. */
function toReply(negotiation: ActiveNegotiation): PendingReply | null {
  const { mine, theirs, termsMatch, myConsent } = negotiation;
  if (termsMatch) return myConsent ? null : { kind: 'consent', negotiation };
  if (theirs && (!mine || theirs.proposalId > mine.proposalId)) {
    return { kind: 'proposal', negotiation };
  }
  return null;
}

/**
 * 협의 목록 API에는 양측 조건이 없어서 진행 중인 협의방마다 조건을 따로 조회한다.
 * 목록 응답에 최신 조건이 추가되면 아래 useQueries는 제거할 수 있다.
 */
export function useDashboardNegotiations(): DashboardNegotiations {
  const listQuery = useMyNegotiations();
  const summaries = listQuery.data ?? [];
  const activeSummaries = summaries.filter((item) => item.status === 'ACTIVE');

  const roomQueries = useQueries({
    queries: activeSummaries.map(({ id }) => ({
      queryKey: chatKeys.room(id),
      queryFn: () => getChatRoom(id),
      staleTime: 5 * 60_000,
    })),
  });
  const proposalQueries = useQueries({
    queries: activeSummaries.map(({ id }) => ({
      queryKey: proposalKeys.history(id),
      queryFn: () => getProposals(id),
    })),
  });
  const consentQueries = useQueries({
    queries: activeSummaries.map(({ id }) => ({
      queryKey: consentKeys.state(id),
      queryFn: () => getConsentState(id),
    })),
  });

  const active = activeSummaries.flatMap((summary, index): ActiveNegotiation[] => {
    const room = roomQueries[index].data;
    const proposals = proposalQueries[index].data;
    const consent = consentQueries[index].data;
    if (!room || !proposals || !consent) return [];

    return [
      {
        summary,
        sellerIsMe: room.sellerIsMe,
        listingQuantity: room.listingQuantity,
        mine: latestTerms(proposals, (item) => item.proposerCompanyId === room.myCompanyId),
        theirs: latestTerms(proposals, (item) => item.proposerCompanyId !== room.myCompanyId),
        termsMatch: consent.termsMatch,
        myConsent: consent.myConsent,
      },
    ];
  });

  const activeReplies = active.map(toReply).filter((reply) => reply !== null);
  const requests = summaries
    .filter((item) => item.status === 'PENDING' && !item.requester)
    .map((summary): PendingReply => ({ kind: 'request', summary }));
  const queries = [listQuery, ...roomQueries, ...proposalQueries, ...consentQueries];

  return {
    isPending: queries.some((query) => query.isPending),
    isError: queries.some((query) => query.isError && query.data === undefined),
    activeCount: activeSummaries.length,
    sentRequestCount: summaries.filter((item) => item.status === 'PENDING' && item.requester)
      .length,
    active,
    replies: [
      ...activeReplies.filter((reply) => reply.kind === 'consent'),
      ...activeReplies.filter((reply) => reply.kind === 'proposal'),
      ...requests,
    ],
  };
}

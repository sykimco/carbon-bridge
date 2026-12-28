import { useMemo } from 'react';

import type { NegotiationSummary } from '../../features/negotiations/negotiationApi';
import { useMyNegotiations } from '../../features/negotiations/negotiationQueries';

export interface ListingNegotiations {
  requests: NegotiationSummary[];
  active: NegotiationSummary[];
  agreed?: NegotiationSummary;
}

const none: ListingNegotiations = { requests: [], active: [] };

/** 내 매물에 들어온 협의를 매물별로 묶는다. 아직 불러오지 못했으면 undefined를 돌려준다. */
export function useListingNegotiations() {
  const { data } = useMyNegotiations();

  return useMemo(() => {
    if (!data) return undefined;

    const received = data.filter((item) => !item.requester);
    const byListing = new Map<number, ListingNegotiations>();
    received.forEach((item) => {
      const entry = byListing.get(item.listingId) ?? { requests: [], active: [] };
      if (item.status === 'PENDING') entry.requests.push(item);
      if (item.status === 'ACTIVE') entry.active.push(item);
      if (item.status === 'AGREED') entry.agreed = item;
      byListing.set(item.listingId, entry);
    });

    return (listingId: number) => byListing.get(listingId) ?? none;
  }, [data]);
}

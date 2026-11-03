import type { Listing, Negotiation } from './types';

export const DEMO_COMPANY = '탄소브릿지 데모기업';

export function getNegotiationParticipants(room: Negotiation, listing: Listing) {
  const requester = room.requesterCompany ?? (listing.owned ? room.company : DEMO_COMPANY);
  const recipient = room.recipientCompany ?? listing.company;
  return { requester, recipient };
}

export function getNegotiationOtherCompany(room: Negotiation, listing: Listing, actor: string) {
  const { requester, recipient } = getNegotiationParticipants(room, listing);
  return actor === requester ? recipient : requester;
}

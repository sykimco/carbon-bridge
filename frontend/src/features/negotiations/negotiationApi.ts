import axios from 'axios';

export interface NegotiationRequest {
  id: number;
  listingId: number;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'AGREED' | 'CLOSED';
}

export interface NegotiationSummary {
  id: number;
  listingId: number;
  listingTitle: string;
  vintageYear: number;
  counterpartyCompanyName: string;
  requester: boolean;
  sellerIsMe: boolean;
  myUnitPrice: number | null;
  counterpartyUnitPrice: number | null;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'AGREED' | 'CLOSED';
  rejectionReason: string | null;
  updatedAt: string;
}

export async function getMyRequest(
  listingId: number,
): Promise<NegotiationRequest | null> {
  const response = await axios.get<NegotiationRequest>(
    `/api/listings/${listingId}/negotiations/mine`,
    { withCredentials: true },
  );

  return response.status === 204 ? null : response.data;
}

export async function requestNegotiation(
  listingId: number,
): Promise<NegotiationRequest> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const response = await axios.post<NegotiationRequest>(
    `/api/listings/${listingId}/negotiations`,
    undefined,
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );

  return response.data;
}

export async function getMyNegotiations(): Promise<NegotiationSummary[]> {
  const response = await axios.get<NegotiationSummary[]>(
    '/api/negotiations',
    { withCredentials: true },
  );
  return response.data;
}

async function csrfHeaders(): Promise<Record<string, string>> {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function acceptNegotiation(id: number): Promise<void> {
  await axios.post(
    `/api/negotiations/${id}/accept`,
    undefined,
    { withCredentials: true, headers: await csrfHeaders() },
  );
}

export async function rejectNegotiation({
  id,
  reason,
}: {
  id: number;
  reason: string;
}): Promise<void> {
  await axios.post(
    `/api/negotiations/${id}/reject`,
    { reason },
    { withCredentials: true, headers: await csrfHeaders() },
  );
}

export async function cancelNegotiation(id: number): Promise<void> {
  await axios.delete(`/api/negotiations/${id}`, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
}
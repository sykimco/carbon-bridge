import axios from 'axios';

import type { VerificationStatus } from '../company/verificationStatus';

export interface CreateListingRequest {
  side: 'BUY' | 'SELL';
  title: string;
  vintageYear: number;
  quantity: number;
  unitPrice: number;
  description: string;
  sellerAttested: boolean;
}

export interface CreateListingResponse {
  id: number;
}

export interface ListingResponse {
  id: number;
  side: 'BUY' | 'SELL';
  title: string;
  vintageYear: number;
  quantity: number;
  unitPrice: number;
  description: string;
  companyName: string;
  companyVerificationStatus: VerificationStatus;
  status: 'OPEN' | 'CLOSED';
  visibility: 'PUBLIC' | 'HIDDEN';
  moderationReason: string | null;
  createdAt: string;
  owned: boolean;
}

export async function createListing(
  request: CreateListingRequest,
): Promise<CreateListingResponse> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const response = await axios.post<CreateListingResponse>(
    '/api/listings',
    request,
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );

  return response.data;
}

export async function getMarketListings(): Promise<ListingResponse[]> {
  const response = await axios.get<ListingResponse[]>('/api/listings', {
    withCredentials: true,
  });
  return response.data;
}

export async function getMyListings(): Promise<ListingResponse[]> {
  const response = await axios.get<ListingResponse[]>('/api/listings/mine', {
    withCredentials: true,
  });
  return response.data;
}

export async function getListing(id: number): Promise<ListingResponse> {
  const response = await axios.get<ListingResponse>(`/api/listings/${id}`, {
    withCredentials: true,
  });
  return response.data;
}

export async function updateListing(
  id: number,
  request: CreateListingRequest,
): Promise<ListingResponse> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const response = await axios.put<ListingResponse>(
    `/api/listings/${id}`,
    request,
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );

  return response.data;
}

export async function deleteListing(id: number): Promise<void> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  await axios.delete(`/api/listings/${id}`, {
    withCredentials: true,
    headers: { [csrf.headerName]: csrf.token },
  });
}
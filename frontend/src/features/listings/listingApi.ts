import axios from 'axios';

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
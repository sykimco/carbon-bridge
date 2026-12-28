import axios from 'axios';

export interface AdminListing {
  id: number;
  title: string;
  companyName: string;
  side: 'BUY' | 'SELL';
  vintageYear: number;
  quantity: number;
  unitPrice: number;
  description: string;
  status: 'OPEN' | 'CLOSED';
  visibility: 'PUBLIC' | 'HIDDEN';
  moderationReason: string | null;
  createdAt: string;
}

export async function getAdminListings(): Promise<AdminListing[]> {
  const { data } = await axios.get<AdminListing[]>('/api/admin/listings', {
    withCredentials: true,
  });
  return data;
}

export async function getAdminListing(id: number): Promise<AdminListing> {
  const { data } = await axios.get<AdminListing>(`/api/admin/listings/${id}`, {
    withCredentials: true,
  });
  return data;
}

async function csrfHeaders() {
  const { data } = await axios.get<{ token: string; headerName: string }>('/api/auth/csrf', {
    withCredentials: true,
  });
  return { [data.headerName]: data.token };
}

export async function hideListing(id: number, reason: string): Promise<AdminListing> {
  const { data } = await axios.post<AdminListing>(
    `/api/admin/listings/${id}/hide`,
    { reason },
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

export async function showListing(id: number): Promise<AdminListing> {
  const { data } = await axios.post<AdminListing>(
    `/api/admin/listings/${id}/show`,
    {},
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

export async function deleteListing(id: number): Promise<void> {
  await axios.delete(`/api/admin/listings/${id}`, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
}

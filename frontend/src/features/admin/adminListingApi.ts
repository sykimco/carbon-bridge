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
  const { data } = await axios.get<AdminListing>(
    `/api/admin/listings/${id}`,
    { withCredentials: true },
  );
  return data;
}
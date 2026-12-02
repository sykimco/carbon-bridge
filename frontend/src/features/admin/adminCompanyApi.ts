import axios from 'axios';

export interface AdminCompany {
  id: number;
  companyName: string;
  businessNumber: string;
  createdAt: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
  listingCount: number;
  activeNegotiationCount: number;
  receivedReportCount: number;
}

export async function getAdminCompanies(): Promise<AdminCompany[]> {
  const { data } = await axios.get<AdminCompany[]>('/api/admin/companies', { withCredentials: true });
  return data;
}

export async function getAdminCompany(id: number): Promise<AdminCompany> {
  const { data } = await axios.get<AdminCompany>(`/api/admin/companies/${id}`, { withCredentials: true });
  return data;
}

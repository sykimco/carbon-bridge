import axios from 'axios';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type VerificationDecision = Exclude<VerificationStatus, 'PENDING'>;

export interface AdminCompany {
  id: number;
  companyName: string;
  businessNumber: string;
  createdAt: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
  verificationStatus: VerificationStatus;
  listingCount: number;
  activeNegotiationCount: number;
  receivedReportCount: number;
}

export interface AdminCompanyDetail extends AdminCompany {
  managerName: string | null;
  managerPhone: string | null;
  loginEmail: string;
}

export async function getAdminCompanies(): Promise<AdminCompany[]> {
  const { data } = await axios.get<AdminCompany[]>('/api/admin/companies', {
    withCredentials: true,
  });
  return data;
}

export async function getAdminCompany(id: number): Promise<AdminCompanyDetail> {
  const { data } = await axios.get<AdminCompanyDetail>(`/api/admin/companies/${id}`, {
    withCredentials: true,
  });
  return data;
}

export async function decideVerification(
  id: number,
  decision: VerificationDecision,
): Promise<AdminCompanyDetail> {
  const { data: csrf } = await axios.get<{ token: string; headerName: string }>('/api/auth/csrf', {
    withCredentials: true,
  });
  const { data } = await axios.patch<AdminCompanyDetail>(
    `/api/admin/companies/${id}/verification`,
    { decision },
    { withCredentials: true, headers: { [csrf.headerName]: csrf.token } },
  );
  return data;
}

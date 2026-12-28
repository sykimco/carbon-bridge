import axios from 'axios';

import type { VerificationStatus } from '../company/verificationStatus';

export type VerificationDecision = Extract<VerificationStatus, 'APPROVED' | 'REJECTED'>;

export interface AdminCompany {
  id: number;
  companyName: string;
  businessNumber: string;
  createdAt: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
  verificationStatus: VerificationStatus;
  verificationRequestedAt: string | null;
  listingCount: number;
  activeNegotiationCount: number;
  receivedReportCount: number;
}

export interface AdminCompanyDetail extends AdminCompany {
  managerName: string | null;
  managerPhone: string | null;
  loginEmail: string;
  /** 제출한 서류의 파일 이름. 심사가 끝나면 삭제되어 null이다. */
  documentName: string | null;
  /** 할당 명단에서 기업명이 같은 곳. 없으면 null이다. */
  allocationMatch: { companyName: string; industry: string } | null;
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

export const verificationDocumentUrl = (id: number) =>
  `/api/admin/companies/${id}/verification/document`;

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

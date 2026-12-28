import axios from 'axios';

import type { VerificationStatus } from './verificationStatus';

export interface CompanyProfile {
  companyName: string;
  businessRegistrationNumber: string;
  representativeName: string | null;
  address: string | null;
  verificationStatus: VerificationStatus;
  verificationRequestedAt: string | null;
  verifiedAt: string | null;
  managerName: string | null;
  managerPhone: string | null;
  loginEmail: string;
}

export async function getMyCompany(): Promise<CompanyProfile> {
  const response = await axios.get<CompanyProfile>('/api/companies/me', {
    withCredentials: true,
  });
  return response.data;
}

export interface UpdateManagerRequest {
  managerName: string;
  managerPhone: string;
}

export async function updateManager(request: UpdateManagerRequest): Promise<CompanyProfile> {
  const { data: csrf } = await axios.get<{ token: string; headerName: string }>('/api/auth/csrf', {
    withCredentials: true,
  });
  const response = await axios.patch<CompanyProfile>('/api/companies/me/manager', request, {
    withCredentials: true,
    headers: { [csrf.headerName]: csrf.token },
  });
  return response.data;
}

export async function requestVerification(document: File): Promise<CompanyProfile> {
  const body = new FormData();
  body.append('document', document);
  const { data: csrf } = await axios.get<{ token: string; headerName: string }>('/api/auth/csrf', {
    withCredentials: true,
  });
  const response = await axios.post<CompanyProfile>('/api/companies/me/verification', body, {
    withCredentials: true,
    headers: { [csrf.headerName]: csrf.token },
  });
  return response.data;
}

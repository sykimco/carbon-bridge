import axios from 'axios';

export interface CompanyProfile {
  companyName: string;
  businessRegistrationNumber: string;
  representativeName: string | null;
  address: string | null;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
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

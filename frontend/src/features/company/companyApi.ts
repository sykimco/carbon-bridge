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

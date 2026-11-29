import { useQuery } from '@tanstack/react-query';
import { getMyCompany } from './companyApi';

export const myCompanyKey = ['company', 'me'] as const;

export function useMyCompany() {
  return useQuery({
    queryKey: myCompanyKey,
    queryFn: getMyCompany,
  });
}
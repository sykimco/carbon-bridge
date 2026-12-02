import { useQuery } from '@tanstack/react-query';
import { getAdminCompanies, getAdminCompany } from './adminCompanyApi';

export const adminCompanyKeys = {
  list: ['admin', 'companies'] as const,
  detail: (id: number) => ['admin', 'companies', id] as const,
};

export function useAdminCompanies() {
  return useQuery({ queryKey: adminCompanyKeys.list, queryFn: getAdminCompanies });
}

export function useAdminCompany(id: number | null) {
  return useQuery({
    queryKey: adminCompanyKeys.detail(id ?? 0),
    queryFn: () => getAdminCompany(id!),
    enabled: id !== null && Number.isSafeInteger(id) && id > 0,
  });
}

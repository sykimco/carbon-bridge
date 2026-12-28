import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  decideVerification,
  getAdminCompanies,
  getAdminCompany,
  type VerificationDecision,
} from './adminCompanyApi';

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

export function useDecideVerification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: VerificationDecision }) =>
      decideVerification(id, decision),
    // 목록 키가 상세 키의 앞부분이라 둘 다 새로 불러온다.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminCompanyKeys.list }),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyCompany, requestVerification, updateManager } from './companyApi';

export const myCompanyKey = ['company', 'me'] as const;

export function useMyCompany() {
  return useQuery({
    queryKey: myCompanyKey,
    queryFn: getMyCompany,
  });
}

export function useUpdateManager() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateManager,
    // 위쪽 바의 담당자 이름도 같은 데이터를 쓰므로 함께 바뀐다.
    onSuccess: (company) => queryClient.setQueryData(myCompanyKey, company),
  });
}

export function useRequestVerification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: requestVerification,
    onSuccess: (company) => queryClient.setQueryData(myCompanyKey, company),
  });
}

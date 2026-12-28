import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  answerInquiry,
  createInquiry,
  getAdminInquiries,
  getMyInquiries,
  getMyInquiry,
} from './inquiryApi';

export const inquiryKeys = {
  mine: ['inquiries', 'mine'] as const,
  detail: (id: number) => ['inquiries', 'detail', id] as const,
  admin: ['admin', 'inquiries'] as const,
};

export function useMyInquiries() {
  return useQuery({
    queryKey: inquiryKeys.mine,
    queryFn: getMyInquiries,
  });
}

export function useMyInquiry(id: number) {
  return useQuery({
    queryKey: inquiryKeys.detail(id),
    queryFn: () => getMyInquiry(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

export function useAdminInquiries() {
  return useQuery({
    queryKey: inquiryKeys.admin,
    queryFn: getAdminInquiries,
    refetchInterval: 10_000,
  });
}

export function useCreateInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInquiry,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.mine });
    },
  });
}

export function useAnswerInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: string }) =>
      answerInquiry(id, body),
    // 목록을 다시 받을 때까지 기다려 답변이 화면에 붙은 뒤 끝난다.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inquiryKeys.admin }),
  });
}
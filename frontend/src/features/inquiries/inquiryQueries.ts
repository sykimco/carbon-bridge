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
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: inquiryKeys.admin });
    },
  });
}
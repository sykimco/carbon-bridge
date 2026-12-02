import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createNotice,
  deleteNotice,
  getNotice,
  getNotices,
  updateNotice,
  type NoticeInput,
} from './noticeApi';

export const noticeKeys = {
  all: ['notices'] as const,
  list: ['notices', 'list'] as const,
  detail: (id: number) => ['notices', 'detail', id] as const,
};

export function useNotices() {
  return useQuery({
    queryKey: noticeKeys.list,
    queryFn: getNotices,
  });
}

export function useNotice(id: number) {
  return useQuery({
    queryKey: noticeKeys.detail(id),
    queryFn: () => getNotice(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

export function useCreateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createNotice,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    },
  });
}

export function useUpdateNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: NoticeInput }) =>
      updateNotice(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    },
  });
}

export function useDeleteNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteNotice,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noticeKeys.all });
    },
  });
}
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { aiState } from './reportAi';
import {
  cancelAiDecision,
  getAdminReport,
  getAdminReports,
  getAiStatus,
  resolveAdminReport,
  startAdminReportReview,
  type ResolveReportRequest,
} from './reportApi';

export const reportKeys = {
  all: ['admin', 'reports'] as const,
  list: ['admin', 'reports', 'list'] as const,
  aiStatus: ['admin', 'reports', 'ai-status'] as const,
  detail: (id: number) => ['admin', 'reports', 'detail', id] as const,
};

export function useAdminReports() {
  return useQuery({
    queryKey: reportKeys.list,
    queryFn: getAdminReports,
    // 조사 중인 신고가 있으면 결과가 나올 때까지 다시 읽는다.
    refetchInterval: (query) =>
      query.state.data?.some((report) => aiState(report) === 'investigating') ? 10_000 : false,
  });
}

export function useAiStatus() {
  return useQuery({
    queryKey: reportKeys.aiStatus,
    queryFn: getAiStatus,
    refetchInterval: 60_000,
  });
}

export function useCancelAiDecision() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelAiDecision,
    onSuccess: (report) => {
      queryClient.setQueryData(reportKeys.detail(report.id), report);
      void queryClient.invalidateQueries({ queryKey: reportKeys.list });
    },
  });
}

export function useAdminReport(id: number | null) {
  return useQuery({
    queryKey: reportKeys.detail(id ?? 0),
    queryFn: () => getAdminReport(id!),
    enabled: id !== null && Number.isSafeInteger(id) && id > 0,
    refetchInterval: (query) =>
      query.state.data?.aiAnalysis?.status === 'PENDING' ? 2_000 : false,
  });
}

export function useResolveReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: ResolveReportRequest }) =>
      resolveAdminReport(id, request),
    onSuccess: (report) => {
      queryClient.setQueryData(reportKeys.detail(report.id), report);
      void queryClient.invalidateQueries({ queryKey: reportKeys.list });
    },
  });
}

export function useStartReportReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startAdminReportReview,
    onSuccess: (report) => {
      queryClient.setQueryData(reportKeys.detail(report.id), report);
      void queryClient.invalidateQueries({ queryKey: reportKeys.list });
    },
  });
}

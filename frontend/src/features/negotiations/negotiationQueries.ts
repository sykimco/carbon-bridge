import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getMyRequest,
  requestNegotiation,
  rejectNegotiation,
  getMyNegotiations,
  acceptNegotiation,
  cancelNegotiation
} from './negotiationApi';

export const negotiationKeys = {
  all: ['negotiations'] as const,
  list: ['negotiations', 'list'] as const,
  myRequest: (listingId: number) =>
    ['negotiations', 'my-request', listingId] as const,
};

export function useMyNegotiationRequest(
  listingId: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: negotiationKeys.myRequest(listingId),
    queryFn: () => getMyRequest(listingId),
    enabled: enabled && Number.isSafeInteger(listingId) && listingId > 0,
  });
}

export function useRequestNegotiation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: requestNegotiation,
    onSuccess: (created) => {
      queryClient.setQueryData(
        negotiationKeys.myRequest(created.listingId),
        created,
      );

      void queryClient.invalidateQueries({queryKey: negotiationKeys.list});
    },
  });
}

export function useMyNegotiations(enabled = true) {
  return useQuery({
    queryKey: negotiationKeys.list,
    queryFn: getMyNegotiations,
    enabled,
    refetchInterval: 10_000, // 다른 기업의 요청·응답을 최대 약 10초 뒤 반영
  });
}

export function useAcceptNegotiation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: acceptNegotiation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: negotiationKeys.all });
    },
  });
}

export function useRejectNegotiation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rejectNegotiation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: negotiationKeys.all });
    },
  });
}

export function useCancelNegotiation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelNegotiation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: negotiationKeys.all });
    },
  });
}

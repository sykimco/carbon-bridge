import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createListing,
  getListing,
  getMarketListings,
  getMyListings,
  updateListing,
  deleteListing
} from './listingApi';
import { negotiationKeys } from '../negotiations/negotiationQueries';

export const listingKeys = {
  all: ['listings'] as const,
  market: ['listings', 'market'] as const,
  mine: ['listings', 'mine'] as const,
  detail: (id: number) => ['listings', 'detail', id] as const,
};

export function useMarketListings() {
  return useQuery({
    queryKey: listingKeys.market,
    queryFn: getMarketListings,
  });
}

export function useMyListings() {
  return useQuery({
    queryKey: listingKeys.mine,
    queryFn: getMyListings,
  });
}

export function useListing(id: number) {
  return useQuery({
    queryKey: listingKeys.detail(id),
    queryFn: () => getListing(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

export function useCreateListing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createListing,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });
}

export function useUpdateListing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      request,
    }: {
      id: number;
      request: Parameters<typeof updateListing>[1];
    }) => updateListing(id, request),

    onSuccess: (updated) => {
      queryClient.setQueryData(listingKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: listingKeys.all });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteListing,
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: listingKeys.market });
      void queryClient.invalidateQueries({ queryKey: listingKeys.mine });
      queryClient.removeQueries({ queryKey: listingKeys.detail(id) });
      // 서버가 남은 협의도 함께 종료한다.
      void queryClient.invalidateQueries({ queryKey: negotiationKeys.all });
    },
  });
}
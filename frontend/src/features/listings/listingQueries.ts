import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createListing,
  getListing,
  getMarketListings,
  getMyListings,
} from './listingApi';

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
import { useQuery } from '@tanstack/react-query';
import { getAdminListing, getAdminListings } from './adminListingApi';

export const adminListingKeys = {
  list: ['admin', 'listings'] as const,
  detail: (id: number) => ['admin', 'listings', id] as const,
};

export function useAdminListings() {
  return useQuery({
    queryKey: adminListingKeys.list,
    queryFn: getAdminListings,
  });
}

export function useAdminListing(id: number) {
  return useQuery({
    queryKey: adminListingKeys.detail(id),
    queryFn: () => getAdminListing(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteListing,
  getAdminListing,
  getAdminListings,
  hideListing,
  showListing,
  type AdminListing,
} from './adminListingApi';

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

function useListingUpdated() {
  const queryClient = useQueryClient();
  return (listing: AdminListing) => {
    queryClient.setQueryData(adminListingKeys.detail(listing.id), listing);
    void queryClient.invalidateQueries({ queryKey: adminListingKeys.list, exact: true });
  };
}

export function useHideListing() {
  const onSuccess = useListingUpdated();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => hideListing(id, reason),
    onSuccess,
  });
}

export function useShowListing() {
  const onSuccess = useListingUpdated();
  return useMutation({ mutationFn: showListing, onSuccess });
}

export function useDeleteAdminListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteListing,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminListingKeys.list, exact: true }),
  });
}

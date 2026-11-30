import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createListing } from './listingApi';

export function useCreateListing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createListing,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });
}
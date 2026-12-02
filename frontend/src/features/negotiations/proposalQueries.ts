import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatKeys } from '../chat/chatQueries';
import { negotiationKeys } from './negotiationQueries';
import { getProposals, submitProposal } from './proposalApi';

export const proposalKeys = {
  history: (roomId: number) =>
    ['negotiations', roomId, 'proposals'] as const,
};

export function useProposals(roomId: number, enabled: boolean) {
  return useQuery({
    queryKey: proposalKeys.history(roomId),
    queryFn: () => getProposals(roomId),
    enabled,
  });
}

export function useSubmitProposal(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      quantity,
      unitPrice,
    }: {
      quantity: number;
      unitPrice: string;
    }) => submitProposal(roomId, quantity, unitPrice),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: proposalKeys.history(roomId),
        }),
        queryClient.invalidateQueries({
          queryKey: ['negotiations', roomId, 'consent'],
        }),
        queryClient.invalidateQueries({
          queryKey: negotiationKeys.list,
        }),
        queryClient.invalidateQueries({
          queryKey: chatKeys.room(roomId),
        }),
        queryClient.invalidateQueries({
          queryKey: ['listings'],
        }),
      ]);
    },
  });
}

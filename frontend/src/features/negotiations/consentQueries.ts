import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatKeys } from '../chat/chatQueries';
import { negotiationKeys } from './negotiationQueries';
import { getConsentState, giveConsent } from './consentApi';
import { proposalKeys } from './proposalQueries';

export const consentKeys = {
  state: (roomId: number) => ['negotiations', roomId, 'consent'] as const,
};

export function useConsentState(roomId: number, enabled: boolean) {
  return useQuery({
    queryKey: consentKeys.state(roomId),
    queryFn: () => getConsentState(roomId),
    enabled,
  });
}

export function useGiveConsent(roomId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ownProposalId,
      otherProposalId,
    }: {
      ownProposalId: number;
      otherProposalId: number;
    }) => giveConsent(roomId, ownProposalId, otherProposalId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: consentKeys.state(roomId) }),
        queryClient.invalidateQueries({ queryKey: proposalKeys.history(roomId) }),
        queryClient.invalidateQueries({ queryKey: chatKeys.room(roomId) }),
        queryClient.invalidateQueries({ queryKey: negotiationKeys.list }),
        queryClient.invalidateQueries({ queryKey: ['listings'] }),
      ]);
    },
  });
}

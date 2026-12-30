import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getAdminAppeals, reviewAdminAppeal, type AppealReviewRequest } from './adminAppealApi';

const adminAppealsKey = ['admin', 'moderation', 'appeals'] as const;

export function useAdminAppeals() {
  return useQuery({ queryKey: adminAppealsKey, queryFn: getAdminAppeals });
}

export function useReviewAppeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: AppealReviewRequest }) =>
      reviewAdminAppeal(id, request),
    // 다른 관리자가 먼저 처리했을 때도 최신 상태를 보여준다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminAppealsKey }),
  });
}

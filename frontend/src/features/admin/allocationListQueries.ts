import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { searchAllocationList } from './allocationListApi';

export function useAllocationList(name: string) {
  return useQuery({
    queryKey: ['admin', 'allocation-list', name],
    queryFn: () => searchAllocationList(name),
    // 검색어를 고치는 동안 앞 결과를 남겨 창이 깜빡이지 않게 한다.
    placeholderData: keepPreviousData,
    // 서버를 다시 배포해야 바뀌는 명단이다.
    staleTime: Infinity,
  });
}

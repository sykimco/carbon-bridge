import { useQuery } from '@tanstack/react-query';
import { getMyTrades, getTrade } from './tradeApi';

export const tradeKeys = {
  all: ['trades'] as const,
  list: ['trades', 'list'] as const,
  detail: (id: number) => ['trades', 'detail', id] as const,
};

export function useMyTrades() {
  return useQuery({
    queryKey: tradeKeys.list,
    queryFn: getMyTrades,
  });
}

export function useTrade(id: number) {
  return useQuery({
    queryKey: tradeKeys.detail(id),
    queryFn: () => getTrade(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}
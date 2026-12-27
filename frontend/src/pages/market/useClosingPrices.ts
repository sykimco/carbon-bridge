import { useMemo } from 'react';

import { useAllowancePrices } from '../../features/allowance/allowancePriceQueries';
import type { AllowancePrice } from '../../shared/allowancePriceTypes';

export type ClosingPrices = Map<string, AllowancePrice>;

/** 종목별 최근 종가. 예시 시세와 실제 매물을 비교하지 않도록 실제 시세가 없으면 비워 둔다. */
export function useClosingPrices(): ClosingPrices {
  const { dataset, isSample } = useAllowancePrices();

  return useMemo(() => {
    const latest: ClosingPrices = new Map();
    if (isSample) return latest;
    dataset.prices.forEach((price) => {
      const saved = latest.get(price.productCode);
      if (!saved || price.date > saved.date) latest.set(price.productCode, price);
    });
    return latest;
  }, [dataset, isSample]);
}

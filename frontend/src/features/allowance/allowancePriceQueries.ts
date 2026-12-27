import { useQuery } from "@tanstack/react-query";

import {
  allowanceProductCodes,
  mockAllowancePrices,
} from "../../shared/allowancePriceMock";
import type { AllowancePriceDataset } from "../../shared/allowancePriceTypes";
import { getAllowancePrices } from "./allowancePriceApi";

/** 서버가 받은 실제 시세가 없거나 불러오지 못하면 예시 데이터를 대신 보여준다. */
export function useAllowancePrices(): {
  dataset: AllowancePriceDataset;
  isSample: boolean;
} {
  const { data } = useQuery({
    queryKey: ["allowance-prices"],
    queryFn: getAllowancePrices,
    // 서버가 아직 시세를 받지 못했다면 다음에 화면을 열 때 다시 확인한다.
    staleTime: (query) => (query.state.data?.asOf ? 60 * 60_000 : 0),
  });

  if (!data?.asOf) return { dataset: mockAllowancePrices, isSample: true };
  const prices = data.prices.filter((price) =>
    allowanceProductCodes.includes(price.productCode),
  );
  return { dataset: { ...data, asOf: data.asOf, prices }, isSample: false };
}

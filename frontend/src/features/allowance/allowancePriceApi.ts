import axios from "axios";

import type { AllowancePrice } from "../../shared/allowancePriceTypes";

export interface AllowancePriceResponse {
  source: string;
  asOf: string | null;
  prices: AllowancePrice[];
}

export async function getAllowancePrices(): Promise<AllowancePriceResponse> {
  const { data } = await axios.get<AllowancePriceResponse>(
    "/api/allowance-prices",
    {
      withCredentials: true,
    },
  );
  return data;
}

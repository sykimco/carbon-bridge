export type AllowanceProductCode = 'KAU24' | 'KAU25' | 'KAU26';
export type AllowancePeriod = '1개월' | '3개월' | '1년';

export interface AllowancePrice {
  date: string;
  productCode: AllowanceProductCode;
  closingPrice: number;
  volume: number;
}

export interface AllowancePriceDataset {
  source: string;
  asOf: string;
  prices: AllowancePrice[];
}

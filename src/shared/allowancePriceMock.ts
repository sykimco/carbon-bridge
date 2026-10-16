import type {
  AllowancePeriod,
  AllowancePrice,
  AllowancePriceDataset,
  AllowanceProductCode,
} from './allowancePriceTypes';

export const allowanceProductCodes: AllowanceProductCode[] = ['KAU24', 'KAU25', 'KAU26'];
export const allowancePeriods: AllowancePeriod[] = ['1개월', '3개월', '1년'];

const REFERENCE_DATE = Date.UTC(2026, 9, 16);
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const SAMPLE_CALENDAR_DAYS = 420;
const PERIOD_DAYS: Record<AllowancePeriod, number> = {
  '1개월': 30,
  '3개월': 90,
  '1년': 365,
};

function createSamplePrices(
  productCode: AllowanceProductCode,
  basePrice: number,
  drift: number,
): AllowancePrice[] {
  const prices: AllowancePrice[] = [];

  for (let day = 0; day < SAMPLE_CALENDAR_DAYS; day += 1) {
    const date = new Date(REFERENCE_DATE - (SAMPLE_CALENDAR_DAYS - 1 - day) * DAY_IN_MS);
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;

    const session = prices.length;
    const wave = Math.sin(session / 13) * 210 + Math.sin(session / 37) * 340;
    const dailyVariation = (((session * 37) % 19) - 9) * 28;
    prices.push({
      date: date.toISOString().slice(0, 10),
      productCode,
      closingPrice: Math.round((basePrice + session * drift + wave + dailyVariation) / 10) * 10,
      volume: 450 + ((session * 179 + basePrice) % 1450),
    });
  }

  return prices;
}

export const mockAllowancePrices: AllowancePriceDataset = {
  source: '개발용 Mock 데이터',
  asOf: '2026-10-16',
  prices: [
    ...createSamplePrices('KAU24', 12500, 1.5),
    ...createSamplePrices('KAU25', 13300, 1.8),
    ...createSamplePrices('KAU26', 14000, 2.1),
  ],
};

export function selectProductPrices(
  dataset: AllowancePriceDataset,
  productCode: AllowanceProductCode,
): AllowancePrice[] {
  const uniqueDates = new Map(
    dataset.prices
      .filter((price) => price.productCode === productCode)
      .map((price) => [price.date, price]),
  );

  return [...uniqueDates.values()].sort((left, right) => left.date.localeCompare(right.date));
}

export function selectAllowancePrices(
  dataset: AllowancePriceDataset,
  productCode: AllowanceProductCode,
  period: AllowancePeriod,
): AllowancePrice[] {
  const productPrices = selectProductPrices(dataset, productCode);
  const lastDate = productPrices.at(-1)?.date;
  if (!lastDate) return [];

  const start = new Date(`${lastDate}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (PERIOD_DAYS[period] - 1));
  const startDate = start.toISOString().slice(0, 10);

  return productPrices.filter((price) => price.date >= startDate && price.date <= lastDate);
}

import type {
  AllowancePeriod,
  AllowancePrice,
  AllowancePriceDataset,
  AllowanceProductCode,
} from "./allowancePriceTypes";

export const allowanceProductCodes: AllowanceProductCode[] = [
  "KAU25",
  "KAU26",
];
export const allowancePeriods: AllowancePeriod[] = ["1개월", "3개월", "1년"];

const REFERENCE_DATE = Date.UTC(2026, 9, 16);
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const SAMPLE_CALENDAR_DAYS = 420;
const PERIOD_DAYS: Record<AllowancePeriod, number> = {
  "1개월": 30,
  "3개월": 90,
  "6개월": 180,
  "1년": 365,
};

function seededRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Fixed-seed fictional samples for UI development, not market data or a forecast.
function createSamplePrices(
  productCode: AllowanceProductCode,
  basePrice: number,
  seed: number,
  volatility: number,
): AllowancePrice[] {
  const prices: AllowancePrice[] = [];
  const random = seededRandom(seed);
  let previousClose = basePrice;
  let trend = 0;
  let targetTrend = 0;
  let nextTrendChange = 0;

  for (let day = 0; day < SAMPLE_CALENDAR_DAYS; day += 1) {
    const date = new Date(
      REFERENCE_DATE - (SAMPLE_CALENDAR_DAYS - 1 - day) * DAY_IN_MS,
    );
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;

    const session = prices.length;
    if (session >= nextTrendChange) {
      targetTrend = (random() - 0.5) * 28;
      nextTrendChange = session + 18 + Math.floor(random() * 34);
    }

    trend += (targetTrend - trend) * 0.07;
    const shortTermMove = (random() + random() + random() - 1.5) * volatility;
    const change = trend + shortTermMove;
    const closingPrice = Math.max(
      1000,
      Math.round((previousClose + change) / 10) * 10,
    );
    const volume = Math.round(260 + random() * 540 + Math.abs(change) * 2);

    prices.push({
      date: date.toISOString().slice(0, 10),
      productCode,
      closingPrice,
      volume,
    });
    previousClose = closingPrice;
  }

  return prices;
}

export const mockAllowancePrices: AllowancePriceDataset = {
  source: "개발용 Mock 데이터",
  asOf: "2026-10-16",
  prices: [
    ...createSamplePrices("KAU25", 13300, 25025, 76),
    ...createSamplePrices("KAU26", 14000, 26026, 84),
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

  return [...uniqueDates.values()].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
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

  return productPrices.filter(
    (price) => price.date >= startDate && price.date <= lastDate,
  );
}

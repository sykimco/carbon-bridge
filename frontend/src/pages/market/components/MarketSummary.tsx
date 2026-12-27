import type { ListingResponse } from '../../../features/listings/listingApi';
import { amount, won } from '../../../shared/mockData';
import { productCode } from '../marketFilters';
import type { ClosingPrices } from '../useClosingPrices';

import styles from './MarketSummary.module.css';

interface MarketSummaryProps {
  listings: ListingResponse[];
  year: string;
  closingPrices: ClosingPrices;
}

function describe(listing: ListingResponse | undefined) {
  return listing
    ? `${productCode(listing.vintageYear)} · ${listing.companyName} · ${amount(listing.quantity)}\u00a0t`
    : '해당 매물 없음';
}

/** 종목마다 가격대가 달라서, 연도를 고르면 그 연도의 매물만으로 최저가·최고가를 구한다. */
export function MarketSummary({ listings, year, closingPrices }: MarketSummaryProps) {
  const targets = year ? listings.filter((item) => String(item.vintageYear) === year) : listings;
  const sells = targets.filter((item) => item.side === 'SELL');
  const buys = targets.filter((item) => item.side === 'BUY');
  const lowestSell = [...sells].sort((left, right) => left.unitPrice - right.unitPrice)[0];
  const highestBuy = [...buys].sort((left, right) => right.unitPrice - left.unitPrice)[0];
  const closing = year
    ? closingPrices.get(productCode(year))
    : [...closingPrices.values()].sort(
        (left, right) =>
          right.date.localeCompare(left.date) || right.productCode.localeCompare(left.productCode),
      )[0];

  const stats = [
    {
      label: '모집 중인 매물',
      value: `${targets.length}건`,
      meta: `매도 ${sells.length} · 매수 ${buys.length}`,
    },
    {
      label: '최저가 매도',
      value: lowestSell ? won(lowestSell.unitPrice) : '—',
      meta: describe(lowestSell),
    },
    {
      label: '최고가 매수',
      value: highestBuy ? won(highestBuy.unitPrice) : '—',
      meta: describe(highestBuy),
    },
  ];
  if (closing) {
    stats.push({
      label: `${closing.productCode} 최근 종가`,
      value: won(closing.closingPrice),
      meta: closing.date.replaceAll('-', '.'),
    });
  }

  return (
    <dl className={styles.summary}>
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>
            <strong>{stat.value}</strong>
            <small>{stat.meta}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}

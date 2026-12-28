import { useAllowancePrices } from '../../features/allowance/allowancePriceQueries';
import type { AllowancePrice } from '../../shared/allowancePriceTypes';
import { amount, won } from '../../shared/mockData';

import styles from './PriceStrip.module.css';

/** 종목마다 가장 최근 종가와 바로 전 거래일 종가를 고른다. */
function latestPrices(prices: AllowancePrice[]) {
  const byProduct = new Map<string, AllowancePrice[]>();
  [...prices]
    .sort((left, right) => right.date.localeCompare(left.date))
    .forEach((price) => {
      byProduct.set(price.productCode, [...(byProduct.get(price.productCode) ?? []), price]);
    });

  return [...byProduct.values()]
    .map(([latest, previous]) => ({
      ...latest,
      change: previous ? latest.closingPrice - previous.closingPrice : 0,
    }))
    .sort((left, right) => left.productCode.localeCompare(right.productCode));
}

/** 모든 화면 위에 두는 종가. 매물을 볼 때나 협의할 때 기준 가격으로 쓴다. */
export function PriceStrip() {
  const { dataset, isSample } = useAllowancePrices();
  const prices = latestPrices(dataset.prices);
  if (prices.length === 0) return null;

  const lastDate =
    prices
      .map((price) => price.date)
      .sort()
      .at(-1) ?? '';
  const [, month, day] = lastDate.split('-').map(Number);

  return (
    <section className={styles.strip} aria-label="배출권 종가">
      <div className={styles.inner}>
        <ul>
          {prices.map(({ productCode, closingPrice, change }) => (
            <li key={productCode}>
              {productCode}
              <strong>{won(closingPrice)}</strong>
              {change !== 0 && (
                <span
                  className={change > 0 ? styles.up : styles.down}
                  role="img"
                  aria-label={`전 거래일보다 ${amount(Math.abs(change))}원 ${change > 0 ? '오름' : '내림'}`}
                >
                  {change > 0 ? '▲' : '▼'} {amount(Math.abs(change))}
                </span>
              )}
            </li>
          ))}
        </ul>
        <p>
          {month}월 {day}일 종가{isSample && ' (예시 데이터)'}
        </p>
      </div>
    </section>
  );
}

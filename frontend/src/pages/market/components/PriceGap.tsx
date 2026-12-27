import { amount } from '../../../shared/mockData';

import styles from './PriceGap.module.css';

interface PriceGapProps {
  price: number;
  closingPrice: number | undefined;
}

/** 최근 종가와의 차이. 높으면 빨간 ▲, 낮으면 파란 ▼로 표시한다. */
export function PriceGap({ price, closingPrice }: PriceGapProps) {
  if (closingPrice === undefined) return null;

  const gap = price - closingPrice;
  if (gap === 0) return <span className={styles.gap}>종가와 같음</span>;

  const label = `종가보다 ${amount(Math.abs(gap))}원 ${gap > 0 ? '높음' : '낮음'}`;
  return (
    <span
      className={`${styles.gap} ${gap > 0 ? styles.up : styles.down}`}
      role="img"
      aria-label={label}
    >
      {gap > 0 ? '▲' : '▼'} {amount(Math.abs(gap))}
    </span>
  );
}

import { Link } from 'react-router-dom';

import { isMySale, type TradeAgreement } from '../../../features/trades/tradeApi';
import { amount, won } from '../../../shared/mockData';
import { productCode } from '../../market/marketFilters';

import styles from './TradeHistoryTable.module.css';

export function TradeHistoryTable({ trades }: { trades: TradeAgreement[] }) {
  const rows = trades.map((trade) => {
    const mySale = isMySale(trade);
    return {
      trade,
      title: (
        <Link className={`u-row-link ${styles.title}`} to={`/trades/${trade.id}`}>
          {trade.counterpartyCompanyName}
        </Link>
      ),
      listing: `${productCode(trade.vintageYear)} · ${trade.listingTitle}`,
      side: mySale ? '매도' : '매수',
      sideClass: mySale ? 'u-sell' : 'u-buy',
      date: new Date(trade.agreedAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      unitPrice: Number(trade.unitPrice),
      total: Number(trade.totalAmount),
    };
  });

  return (
    <>
      <table className={`u-table ${styles.table}`}>
        <thead>
          <tr>
            <th scope="col">상대 기업</th>
            <th scope="col">구분</th>
            <th scope="col">합의일</th>
            <th scope="col">수량(t)</th>
            <th scope="col">단가(원)</th>
            <th scope="col">총액(원)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ trade, title, listing, side, sideClass, date, unitPrice, total }) => (
            <tr key={trade.id}>
              <th scope="row">
                {title}
                <small>{listing}</small>
              </th>
              <td className={sideClass}>{side}</td>
              <td>{date}</td>
              <td>{amount(trade.quantity)}</td>
              <td>{amount(unitPrice)}</td>
              <td>
                <strong>{amount(total)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={`u-cards ${styles.cards}`}>
        {rows.map(({ trade, title, listing, side, sideClass, date, unitPrice, total }) => (
          <li key={trade.id}>
            <div className={styles.cardHead}>
              {title}
              <span>{date}</span>
            </div>
            <small>
              <b className={sideClass}>{side}</b> {listing}
            </small>
            <div className={styles.cardTerms}>
              <strong>{won(total)}</strong>
              <span>
                {won(unitPrice)} · {amount(trade.quantity)} t
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

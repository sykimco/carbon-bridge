import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import type { TradeAgreement } from '../../../features/trades/tradeApi';

import styles from './TradeHistoryTable.module.css';

interface TradeHistoryTableProps {
  trades: TradeAgreement[];
}

const number = (value: number | string) =>
  Number(value).toLocaleString('ko-KR');

export default function TradeHistoryTable({
  trades,
}: TradeHistoryTableProps) {
  const navigate = useNavigate();

  return (
    <div className={`${styles.tableWrap} u-scroll-x`}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>합의 번호</th>
            <th>상대 기업</th>
            <th>상품</th>
            <th>합의 수량</th>
            <th>합의 단가</th>
            <th>합의 총액</th>
            <th>상태</th>
            <th><span className="u-sr-only">합의 상세</span></th>
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr
              key={trade.id}
              onClick={() => navigate(`/trades/${trade.id}`)}
            >
              <td>#TR-{trade.id}</td>
              <td><strong>{trade.counterpartyCompanyName}</strong></td>
              <td>KAU {trade.vintageYear}</td>
              <td>{number(trade.quantity)} t</td>
              <td>{number(trade.unitPrice)}원/t</td>
              <td>{number(trade.totalAmount)}원</td>
              <td><Badge tone="purple">조건 합의</Badge></td>
              <td><ArrowRight size={13} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
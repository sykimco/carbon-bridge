import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { amount, won } from '../../../shared/mockData';
import type { Listing, Negotiation } from '../../../shared/types';

import styles from './TradeHistoryTable.module.css';

interface TradeHistoryTableProps {
  negotiations: Negotiation[];
  listings: Listing[];
}

export default function TradeHistoryTable({ negotiations, listings }: TradeHistoryTableProps) {
  const navigate = useNavigate();
  return (
    <div className={`${styles.tableWrap} u-scroll-x`}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>거래 번호</th>
            <th>상대 기업</th>
            <th>상품</th>
            <th>확정 수량</th>
            <th>확정 단가</th>
            <th>합의 총액</th>
            <th>상태</th>
            <th>
              <span className="u-sr-only">거래 상세</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {negotiations.map((negotiation) => {
            const listing = listings.find((item) => item.id === negotiation.listingId);
            const quantity = negotiation.myProposal?.quantity || 0;
            const price = negotiation.myProposal?.price || 0;

            return (
              <tr key={negotiation.id} onClick={() => navigate(`/trades/${negotiation.id}`)}>
                <td>#TR-{negotiation.id}</td>
                <td>
                  <strong>{negotiation.company}</strong>
                </td>
                <td>KAU {listing?.vintage || 2025}</td>
                <td>{amount(quantity)} t</td>
                <td>{won(price)}</td>
                <td>{won(quantity * price)}</td>
                <td>
                  <Badge tone="purple">조건 합의</Badge>
                </td>
                <td>
                  <ArrowRight size={13} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

import { Link } from 'react-router-dom';

import type { NegotiationSummary } from '../../../features/negotiations/negotiationApi';
import { amount } from '../../../shared/mockData';
import { productCode } from '../../market/marketFilters';

import styles from './NegotiationRows.module.css';

interface NegotiationRowsProps {
  negotiations: NegotiationSummary[];
  onOpenRequest: (request: NegotiationSummary) => void;
}

function statusOf({ status, requester }: NegotiationSummary) {
  if (status === 'PENDING') return { label: requester ? '보낸 요청' : '받은 요청', className: '' };
  if (status === 'ACTIVE') return { label: '협의 중', className: '' };
  if (status === 'AGREED') return { label: '합의 완료', className: styles.agreed };
  return { label: status === 'REJECTED' ? '거절됨' : '종료', className: styles.ended };
}

/** 요청은 아직 채팅방이 없어 답변 창을 열고, 거절된 협의는 열 화면이 없다. */
function RowTitle({
  negotiation,
  onOpenRequest,
}: {
  negotiation: NegotiationSummary;
  onOpenRequest: NegotiationRowsProps['onOpenRequest'];
}) {
  const { id, status, counterpartyCompanyName: name } = negotiation;
  if (status === 'REJECTED') return <span className={styles.name}>{name}</span>;
  if (status === 'PENDING') {
    return (
      <button
        type="button"
        className={`${styles.name} u-row-link`}
        onClick={() => onOpenRequest(negotiation)}
      >
        {name}
      </button>
    );
  }
  return (
    <Link className={`${styles.name} u-row-link`} to={`/negotiations/${id}`}>
      {name}
    </Link>
  );
}

export function NegotiationRows({ negotiations, onOpenRequest }: NegotiationRowsProps) {
  const rows = negotiations.map((negotiation) => {
    const { sellerIsMe, myUnitPrice, counterpartyUnitPrice, rejectionReason } = negotiation;
    const updatedAt = new Date(negotiation.updatedAt).toLocaleString('ko-KR', {
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const status = statusOf(negotiation);
    const ended = status.className === styles.ended;
    return {
      id: negotiation.id,
      title: <RowTitle negotiation={negotiation} onOpenRequest={onOpenRequest} />,
      listing: `${productCode(negotiation.vintageYear)} · ${negotiation.listingTitle}`,
      side: sellerIsMe ? '매도' : '매수',
      sideClass: ended ? styles.ended : sellerIsMe ? 'u-sell' : 'u-buy',
      status,
      detail: rejectionReason ? `${updatedAt} · 사유: ${rejectionReason}` : updatedAt,
      myPrice: myUnitPrice === null ? '—' : amount(myUnitPrice),
      theirPrice: counterpartyUnitPrice === null ? '—' : amount(counterpartyUnitPrice),
    };
  });

  return (
    <>
      <table className={`u-table ${styles.table}`}>
        <thead>
          <tr>
            <th scope="col">상대 기업</th>
            <th scope="col">구분</th>
            <th scope="col">상태</th>
            <th scope="col">내 단가(원)</th>
            <th scope="col">상대 단가(원)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">
                {row.title}
                <small>{row.listing}</small>
              </th>
              <td className={row.sideClass}>{row.side}</td>
              <td>
                <b className={row.status.className}>{row.status.label}</b>
                <small>{row.detail}</small>
              </td>
              <td>{row.myPrice}</td>
              <td>{row.theirPrice}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={`u-cards ${styles.cards}`}>
        {rows.map((row) => (
          <li key={row.id}>
            <div className={styles.cardHead}>
              {row.title}
              <b className={row.status.className}>{row.status.label}</b>
            </div>
            <small>
              <b className={row.sideClass}>{row.side}</b> {row.listing}
            </small>
            <small>{row.detail}</small>
            <dl>
              <div>
                <dt>내 단가(원)</dt>
                <dd>{row.myPrice}</dd>
              </div>
              <div>
                <dt>상대 단가(원)</dt>
                <dd>{row.theirPrice}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

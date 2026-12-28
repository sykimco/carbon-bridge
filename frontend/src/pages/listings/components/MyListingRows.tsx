import { Link } from 'react-router-dom';

import { ActionMenu } from '../../../components/ui/ActionMenu';
import type { ListingResponse } from '../../../features/listings/listingApi';
import { amount, won } from '../../../shared/mockData';
import { productCode } from '../../market/marketFilters';
import type { ListingNegotiations } from '../useListingNegotiations';

import styles from './MyListingRows.module.css';

interface MyListingRowsProps {
  listings: ListingResponse[];
  negotiationsOf?: (listingId: number) => ListingNegotiations;
  onEdit: (listing: ListingResponse) => void;
  onDelete: (listing: ListingResponse) => void;
}

const fromHere = { returnTo: '/my/listings' };

function statusOf({ status, visibility }: ListingResponse) {
  if (status === 'CLOSED') return { label: '모집 종료', className: styles.closed };
  if (visibility === 'HIDDEN') return { label: '비공개', className: styles.hidden };
  return { label: '모집 중', className: styles.open };
}

function NegotiationLinks({ negotiations }: { negotiations?: ListingNegotiations }) {
  if (!negotiations) return <>—</>;

  const { requests, active, agreed } = negotiations;
  if (agreed) {
    return (
      <Link to={`/negotiations/${agreed.id}`} state={fromHere}>
        합의 · {agreed.counterpartyCompanyName}
      </Link>
    );
  }
  if (!requests.length && !active.length) return <>없음</>;

  return (
    <>
      {requests.length > 0 && (
        <Link className={styles.request} to="/negotiations?tab=requests">
          새 요청 {requests.length}
        </Link>
      )}
      {active.length > 0 && (
        <Link
          className={styles.active}
          to={active.length === 1 ? `/negotiations/${active[0].id}` : '/negotiations?tab=active'}
          state={fromHere}
        >
          진행 중 {active.length}
        </Link>
      )}
    </>
  );
}

export function MyListingRows({ listings, negotiationsOf, onEdit, onDelete }: MyListingRowsProps) {
  const rows = listings.map((listing) => ({
    listing,
    sideLabel: listing.side === 'SELL' ? '매도' : '매수',
    sideClass: listing.side === 'SELL' ? 'u-sell' : 'u-buy',
    status: statusOf(listing),
    meta: `${productCode(listing.vintageYear)} · ${new Date(listing.createdAt).toLocaleDateString(
      'ko-KR',
      { month: 'long', day: 'numeric' },
    )}`,
    reason: listing.visibility === 'HIDDEN' && listing.moderationReason,
    links: <NegotiationLinks negotiations={negotiationsOf?.(listing.id)} />,
    menu: (
      <ActionMenu
        title={listing.title}
        onEdit={listing.status === 'OPEN' ? () => onEdit(listing) : undefined}
        onDelete={() => onDelete(listing)}
      />
    ),
  }));

  return (
    <>
      <table className={`u-table ${styles.table}`}>
        <thead>
          <tr>
            <th scope="col">구분</th>
            <th scope="col">매물</th>
            <th scope="col">상태</th>
            <th scope="col">협의</th>
            <th scope="col">수량(t)</th>
            <th scope="col">희망 단가(원)</th>
            <th scope="col">총액(원)</th>
            <th scope="col">관리</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ listing, sideLabel, sideClass, status, meta, reason, links, menu }) => (
            <tr key={listing.id}>
              <td className={sideClass}>{sideLabel}</td>
              <th scope="row">
                <Link className={`u-row-link ${styles.title}`} to={`/market/${listing.id}`}>
                  {listing.title}
                </Link>
                <small>{meta}</small>
                {reason && <small className={styles.hidden}>비공개 사유: {reason}</small>}
              </th>
              <td className={status.className}>{status.label}</td>
              <td>
                <span className={styles.links}>{links}</span>
              </td>
              <td>{amount(listing.quantity)}</td>
              <td>
                <strong>{amount(listing.unitPrice)}</strong>
              </td>
              <td>{amount(listing.quantity * listing.unitPrice)}</td>
              <td>{menu}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className={`u-cards ${styles.cards}`}>
        {rows.map(({ listing, sideLabel, sideClass, status, meta, reason, links, menu }) => (
          <li key={listing.id}>
            <div className={styles.cardMeta}>
              <span>
                <b className={sideClass}>{sideLabel}</b> {meta}
              </span>
              <span className={status.className}>{status.label}</span>
              {menu}
            </div>
            <Link className={`u-row-link ${styles.title}`} to={`/market/${listing.id}`}>
              {listing.title}
            </Link>
            {reason && <small className={styles.hidden}>비공개 사유: {reason}</small>}
            <div className={styles.cardTerms}>
              <span>
                <strong>{won(listing.unitPrice)}</strong>
                {amount(listing.quantity)} t
              </span>
              <span className={styles.links}>{links}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

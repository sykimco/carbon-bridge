import { Link } from 'react-router-dom';

import { VerifiedMark } from '../../../components/ui/VerifiedMark';
import type { ListingResponse } from '../../../features/listings/listingApi';
import { useMyNegotiations } from '../../../features/negotiations/negotiationQueries';
import { amount, won } from '../../../shared/mockData';
import { productCode } from '../marketFilters';
import type { ClosingPrices } from '../useClosingPrices';

import { PriceGap } from './PriceGap';
import styles from './ListingResults.module.css';

interface ListingResultsProps {
  listings: ListingResponse[];
  closingPrices: ClosingPrices;
}

type MyStatus = '협의 중' | '수락 대기';

export function ListingResults({ listings, closingPrices }: ListingResultsProps) {
  const { data: negotiations = [] } = useMyNegotiations();
  const myStatus = new Map<number, MyStatus>();
  negotiations.forEach(({ listingId, requester, status }) => {
    if (requester && status === 'ACTIVE') myStatus.set(listingId, '협의 중');
    if (requester && status === 'PENDING') myStatus.set(listingId, '수락 대기');
  });

  const rows = listings.map((listing) => ({
    listing,
    code: productCode(listing.vintageYear),
    sideLabel: listing.side === 'SELL' ? '매도' : '매수',
    sideClass: listing.side === 'SELL' ? 'u-sell' : 'u-buy',
    date: new Date(listing.createdAt).toLocaleDateString('ko-KR', {
      month: 'long',
      day: 'numeric',
    }),
    status: myStatus.get(listing.id),
    closing: closingPrices.get(productCode(listing.vintageYear))?.closingPrice,
  }));
  const statusBadge = (status: MyStatus | undefined) =>
    status && (
      <span className={status === '협의 중' ? styles.active : styles.waiting}>{status}</span>
    );

  return (
    <>
      <div className={`${styles.tableWrap} u-scroll-x`}>
        <table className={`u-table ${styles.table}`}>
          <thead>
            <tr>
              <th scope="col">구분</th>
              <th scope="col">상품</th>
              <th scope="col">매물</th>
              <th scope="col">등록 기업</th>
              <th scope="col">수량(t)</th>
              <th scope="col">희망 단가(원)</th>
              {closingPrices.size > 0 && <th scope="col">종가 대비</th>}
              <th scope="col">총액(원)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ listing, code, sideLabel, sideClass, date, status, closing }) => (
              <tr key={listing.id}>
                <td className={sideClass}>{sideLabel}</td>
                <td>{code}</td>
                <th scope="row">
                  <Link className="u-row-link" to={`/market/${listing.id}`}>
                    {listing.title}
                  </Link>
                  {statusBadge(status)}
                  <small>{date}</small>
                </th>
                <td>
                  {listing.companyName}
                  {listing.companyVerificationStatus === 'APPROVED' && <VerifiedMark />}
                </td>
                <td>{amount(listing.quantity)}</td>
                <td>
                  <strong>{amount(listing.unitPrice)}</strong>
                </td>
                {closingPrices.size > 0 && (
                  <td>
                    <PriceGap price={listing.unitPrice} closingPrice={closing} />
                  </td>
                )}
                <td>{amount(listing.quantity * listing.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className={`u-cards ${styles.cards}`}>
        {rows.map(({ listing, code, sideLabel, sideClass, date, status, closing }) => (
          <li key={listing.id}>
            <Link to={`/market/${listing.id}`}>
              <span className={styles.cardMeta}>
                <span>
                  <b className={sideClass}>{sideLabel}</b> {code} · {date}
                </span>
                {statusBadge(status)}
              </span>
              <strong className={styles.cardTitle}>{listing.title}</strong>
              <span className={styles.cardTerms}>
                <span>
                  <strong>{won(listing.unitPrice)}</strong>
                  <PriceGap price={listing.unitPrice} closingPrice={closing} />
                </span>
                <span>
                  <b>{amount(listing.quantity)} t</b>
                  <span>
                    {listing.companyName}
                    {listing.companyVerificationStatus === 'APPROVED' && <VerifiedMark />}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

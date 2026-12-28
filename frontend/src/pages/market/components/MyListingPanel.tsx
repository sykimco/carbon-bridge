import { Link } from 'react-router-dom';

import type { ListingResponse } from '../../../features/listings/listingApi';
import type { ListingNegotiations } from '../../listings/useListingNegotiations';

import styles from './ListingPanel.module.css';

interface MyListingPanelProps {
  listing: ListingResponse;
  negotiations?: ListingNegotiations;
  onDelete: () => void;
}

function CountLink({ count, to }: { count?: number; to: string }) {
  if (count === undefined) return <>—</>;
  return count ? <Link to={to}>{count}건</Link> : <>0건</>;
}

export function MyListingPanel({ listing, negotiations, onDelete }: MyListingPanelProps) {
  const open = listing.status === 'OPEN';
  const hidden = open && listing.visibility === 'HIDDEN';
  const active = negotiations?.active;

  return (
    <aside className={`u-box ${styles.panel}`} aria-label="내 매물 관리">
      <div className={styles.status}>
        <strong>내 매물</strong>
        <strong className={hidden ? styles.hidden : open ? styles.open : styles.closed}>
          {hidden ? '비공개' : open ? '모집 중' : '모집 종료'}
        </strong>
      </div>
      {hidden && listing.moderationReason && (
        <p className={styles.reason}>비공개 사유: {listing.moderationReason}</p>
      )}
      <dl className={styles.counts}>
        {negotiations?.agreed ? (
          <div>
            <dt>합의한 기업</dt>
            <dd>
              <Link to={`/negotiations/${negotiations.agreed.id}`}>
                {negotiations.agreed.counterpartyCompanyName}
              </Link>
            </dd>
          </div>
        ) : (
          <>
            <div>
              <dt>받은 요청</dt>
              <dd>
                <CountLink count={negotiations?.requests.length} to="/negotiations?tab=requests" />
              </dd>
            </div>
            <div>
              <dt>협의 중</dt>
              <dd>
                <CountLink
                  count={active?.length}
                  to={
                    active?.length === 1
                      ? `/negotiations/${active[0].id}`
                      : '/negotiations?tab=active'
                  }
                />
              </dd>
            </div>
          </>
        )}
      </dl>
      <div className={styles.manage}>
        {open && (
          <Link className={styles.primary} to={`/my/listings/${listing.id}/edit`}>
            매물 수정
          </Link>
        )}
        <button type="button" className={styles.delete} onClick={onDelete}>
          매물 삭제
        </button>
      </div>
    </aside>
  );
}

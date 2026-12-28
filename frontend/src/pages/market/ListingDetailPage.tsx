import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useListing } from '../../features/listings/listingQueries';
import { amount, won } from '../../shared/mockData';
import { DeleteListingDialog } from '../listings/components/DeleteListingDialog';
import { useListingNegotiations } from '../listings/useListingNegotiations';

import { MyListingPanel } from './components/MyListingPanel';
import { PriceGap } from './components/PriceGap';
import { RequestPanel } from './components/RequestPanel';
import { productCode } from './marketFilters';
import { useClosingPrices } from './useClosingPrices';

import styles from './ListingDetailPage.module.css';

export function ListingDetailPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = Number(listingId);
  const { data: listing, isPending, isError } = useListing(id);
  const closingPrices = useClosingPrices();
  const negotiationsOf = useListingNegotiations();
  const [deleting, setDeleting] = useState(false);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <EmptyState title="잘못된 매물 주소입니다" text="주소를 확인해 주세요." />;
  }
  if (isPending) return <p>매물을 불러오는 중...</p>;
  if (isError || !listing) {
    return (
      <EmptyState
        title="게시물을 찾을 수 없습니다"
        text="삭제되었거나 조회할 수 없는 매물입니다."
        action={<Button onClick={() => navigate('/market')}>마켓으로 돌아가기</Button>}
      />
    );
  }

  const code = productCode(listing.vintageYear);
  const closing = closingPrices.get(code);
  const negotiations = negotiationsOf?.(listing.id);

  return (
    <div className={`u-page ${styles.page}`}>
      <header className="u-detail-heading">
        <Link
          className="u-back"
          to={listing.owned ? '/my/listings' : '/market'}
          aria-label={listing.owned ? '내 거래 관리로' : '거래 마켓으로'}
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div>
          <h1>{listing.title}</h1>
          <p>
            <b className={listing.side === 'SELL' ? 'u-sell' : 'u-buy'}>
              {listing.side === 'SELL' ? '매도' : '매수'}
            </b>{' '}
            ·{' '}
            {new Date(listing.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}{' '}
            등록
          </p>
        </div>
      </header>

      <div className="u-columns">
        <div className={styles.main}>
          <section className={`u-box ${styles.card}`} aria-label="거래 조건">
            <span className={styles.label}>희망 단가</span>
            <div className={styles.price}>
              <strong>{won(listing.unitPrice)}</strong>
              {closing && (
                <>
                  <PriceGap price={listing.unitPrice} closingPrice={closing.closingPrice} />
                  <small>
                    {code} 최근 종가 {won(closing.closingPrice)}
                  </small>
                </>
              )}
            </div>
            <dl className={styles.terms}>
              <div>
                <dt>수량</dt>
                <dd>{amount(listing.quantity)} t</dd>
              </div>
              <div>
                <dt>총액</dt>
                <dd>{won(listing.quantity * listing.unitPrice)}</dd>
              </div>
              <div>
                <dt>상품</dt>
                <dd>
                  {code} · {listing.vintageYear}년 배출권
                </dd>
              </div>
            </dl>
          </section>
          <section className={`u-box ${styles.card}`}>
            <h2>거래 설명</h2>
            <p className={styles.description}>{listing.description}</p>
          </section>
        </div>

        {listing.owned ? (
          <MyListingPanel
            listing={listing}
            negotiations={negotiations}
            onDelete={() => setDeleting(true)}
          />
        ) : (
          <RequestPanel listing={listing} />
        )}
      </div>

      <p className="u-footnote">
        가격과 수량은 등록 기업의 희망 조건입니다. 신원 인증은 배출권 보유 수량을 보증하지 않습니다.
      </p>

      {deleting && (
        <DeleteListingDialog
          listing={listing}
          negotiations={negotiations}
          onClose={() => setDeleting(false)}
          onDeleted={() => navigate('/my/listings', { replace: true })}
        />
      )}
    </div>
  );
}

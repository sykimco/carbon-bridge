import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Dialog, DialogActions } from '../../components/ui/Dialog';
import {
  useAdminListing,
  useDeleteAdminListing,
  useHideListing,
  useShowListing,
} from '../../features/admin/adminListingQueries';
import { amount, won } from '../../shared/mockData';
import { productCode } from '../market/marketFilters';
import { SupportNotFound } from '../support/components/SupportDetail';
import { formatDate } from '../support/supportFormat';

import { AdminDetail, Facts } from './components/AdminDetail';

import styles from './AdminDetail.module.css';

export function AdminListingDetailPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = Number(listingId);
  const { data: listing, isPending, isError } = useAdminListing(id);
  const hideListing = useHideListing();
  const showListing = useShowListing();
  const deleteListing = useDeleteAdminListing();
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 게시물 번호입니다.</p>;
  }
  if (isPending) return <p>게시물을 불러오는 중...</p>;
  if (isError) {
    return (
      <SupportNotFound
        title="게시물을 찾을 수 없습니다"
        text="삭제되었거나 존재하지 않는 게시물입니다."
        listPath="/admin/listings"
      />
    );
  }

  const hidden = listing.visibility === 'HIDDEN';
  const selling = listing.side === 'SELL';
  const noReason = tried && !reason.trim();

  const ask = () => {
    hideListing.reset();
    setReason('');
    setTried(false);
    setAsking(true);
  };
  const hide = () => {
    setTried(true);
    if (!reason.trim()) return;
    hideListing.mutate({ id, reason: reason.trim() }, { onSuccess: () => setAsking(false) });
  };

  return (
    <>
      <AdminDetail
        title={listing.title}
        meta={`${listing.companyName} · ${formatDate(listing.createdAt)} 등록`}
        backTo="/admin/listings"
        backLabel="게시물 관리로"
        side={
          <section className={`u-box ${styles.card} ${styles.panel}`} aria-label="게시물 상태">
            <Facts
              rows={[
                ['모집', listing.status === 'OPEN' ? '모집 중' : '모집 종료'],
                [
                  '공개',
                  <span key="visibility" className={hidden ? styles.danger : undefined}>
                    {hidden ? '비공개' : '공개'}
                  </span>,
                ],
              ]}
            />
            {hidden && listing.moderationReason && (
              <p className={styles.reason}>
                <span>비공개 사유</span>
                {listing.moderationReason}
              </p>
            )}
            {hidden ? (
              <button
                type="button"
                disabled={showListing.isPending}
                onClick={() => showListing.mutate(id)}
              >
                {showListing.isPending ? '저장 중' : '다시 공개'}
              </button>
            ) : (
              listing.status === 'OPEN' && (
                <button type="button" onClick={ask}>
                  비공개로 바꾸기
                </button>
              )
            )}
            {showListing.isError && (
              <p role="alert" className="u-field-error">
                저장하지 못했습니다. 다시 시도해 주세요.
              </p>
            )}
            {listing.status === 'OPEN' ? (
              <button
                type="button"
                className={styles.delete}
                onClick={() => {
                  deleteListing.reset();
                  setDeleting(true);
                }}
              >
                게시물 삭제
              </button>
            ) : (
              <p className={styles.note}>합의가 끝난 게시물은 삭제할 수 없습니다.</p>
            )}
          </section>
        }
      >
        <section className={`u-box ${styles.card} ${styles.main}`} aria-label="게시물 정보">
          <div className={styles.total}>
            <span>총액</span>
            <strong>{won(listing.quantity * listing.unitPrice)}</strong>
          </div>
          <Facts
            rows={[
              [
                '구분',
                <span key="side" className={selling ? 'u-sell' : 'u-buy'}>
                  {selling ? '매도' : '매수'}
                </span>,
              ],
              ['상품', `${productCode(listing.vintageYear)} · ${listing.vintageYear}년 배출권`],
              ['수량', `${amount(listing.quantity)} t`],
              ['단가', won(listing.unitPrice)],
            ]}
          />
          <div className={styles.text}>
            <h2>설명</h2>
            <p>{listing.description}</p>
          </div>
        </section>
      </AdminDetail>

      {asking && (
        <Dialog title="이 게시물을 비공개할까요?" onClose={() => setAsking(false)}>
          <p>거래 마켓에서 보이지 않게 됩니다. 사유는 등록한 기업에게 보입니다.</p>
          <label className={styles.field}>
            <span>사유</span>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-invalid={noReason}
            />
            {noReason && <small className="u-field-error">사유를 입력해 주세요.</small>}
          </label>
          {hideListing.isError && <p role="alert">저장하지 못했습니다. 다시 시도해 주세요.</p>}
          <DialogActions>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              취소
            </Button>
            <Button className={styles.confirm} disabled={hideListing.isPending} onClick={hide}>
              {hideListing.isPending ? '저장 중' : '비공개'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {deleting && (
        <Dialog title="이 게시물을 삭제할까요?" onClose={() => setDeleting(false)}>
          <p>{listing.title}</p>
          <p>되돌릴 수 없고, 진행 중인 협의도 모두 종료됩니다.</p>
          {deleteListing.isError && <p role="alert">삭제하지 못했습니다. 다시 시도해 주세요.</p>}
          <DialogActions>
            <Button variant="secondary" onClick={() => setDeleting(false)}>
              취소
            </Button>
            <Button
              className={styles.confirm}
              disabled={deleteListing.isPending}
              onClick={() =>
                deleteListing.mutate(id, {
                  onSuccess: () => navigate('/admin/listings', { replace: true }),
                })
              }
            >
              {deleteListing.isPending ? '삭제 중' : '삭제'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}

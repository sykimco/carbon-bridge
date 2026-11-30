import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';
import { useDeleteListing, useListing } from '../../features/listings/listingQueries';
import { useState } from 'react';
import {
  useMyNegotiationRequest,
  useRequestNegotiation,
} from '../../features/negotiations/negotiationQueries';

import styles from './ListingDetailPage.module.css';

export function ListingDetailPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = Number(listingId);
  const { data: listing, isPending, isError } = useListing(id);
  const [requestError, setRequestError] = useState('');
  const requestMutation = useRequestNegotiation();

  const myRequestQuery = useMyNegotiationRequest(
    id,
    Boolean(
      listing &&
      !listing.owned &&
      listing.status === 'OPEN' &&
      listing.visibility === 'PUBLIC',
    ),
  );

  const handleRequest = async () => {
    setRequestError('');

    try {
      await requestMutation.mutateAsync(id);
    } catch {
      setRequestError('협의 요청에 실패했습니다. 이미 요청했다면 화면을 새로고침해 주세요.');
    }
  };

  const deleteListingMutation = useDeleteListing();

  const handleDelete = async () => {
    if (!window.confirm('이 게시물을 삭제할까요?')) return;

    try {
      await deleteListingMutation.mutateAsync(id);
      navigate('/my/listings', { replace: true });
    } catch {
      window.alert('게시물 삭제에 실패했습니다. 다시 시도해 주세요.');
    }
  };

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <EmptyState title="잘못된 매물 주소입니다" text="주소를 확인해 주세요." />;
  }

  if (isPending) {
    return <p>매물을 불러오는 중...</p>;
  }

  if (isError || !listing) {
    return (
      <EmptyState
        title="게시물을 찾을 수 없습니다"
        text="삭제되었거나 조회할 수 없는 매물입니다."
        action={<Button onClick={() => navigate('/market')}>마켓으로 돌아가기</Button>}
      />
    );
  }

  return (
    <>
      <button
        className={styles.back}
        onClick={() => navigate(listing.owned ? '/my/listings' : '/market')}
      >
        <ArrowLeft size={13} /> {listing.owned ? '내 거래 관리' : '거래 마켓'}으로 돌아가기
      </button>
      <PageHeading
        eyebrow={`LISTING / #${listing.id}`}
        title={listing.title}
        description={`등록일 ${new Date(listing.createdAt).toLocaleDateString('ko-KR')}`}
        action={
          <>
            <Badge tone={listing.status === 'OPEN' ? 'green' : 'neutral'}>
              {listing.status === 'OPEN' ? '모집 중' : '모집 종료'}
            </Badge>
            {listing.visibility === 'HIDDEN' && <Badge tone="red">비공개</Badge>}
          </>
        }
      />
      <div className={styles.detailGrid}>
        <div className={styles.detailMain}>
          <Card>
            <CardHeader
              title="거래 조건"
              action={
                <Badge tone={listing.side === 'SELL' ? 'red' : 'green'}>
                  {listing.side === 'SELL' ? '매도' : '매수'}
                </Badge>
              }
            />
            <div className={styles.conditionGrid}>
              <div>
                <span>거래 상품</span>
                <strong>KAU 할당배출권</strong>
              </div>
              <div>
                <span>대상 연도</span>
                <strong>{listing.vintageYear}년</strong>
              </div>
              <div>
                <span>거래 수량</span>
                <strong>
                  {amount(listing.quantity)} <small>tCO₂eq</small>
                </strong>
              </div>
              <div>
                <span>희망 단가</span>
                <strong>
                  {won(listing.unitPrice)} <small>/ t</small>
                </strong>
              </div>
            </div>
            <div className={styles.totalBar}>
              <span>희망 거래 총액</span>
              <strong>{won(listing.quantity * listing.unitPrice)}</strong>
            </div>
          </Card>
          <Card>
            <CardHeader title="거래 설명" />
            <p className={styles.description}>{listing.description}</p>
          </Card>
        </div>
        <div className={styles.detailAside}>
          <Card>
            <CardHeader title="등록 기업" />
            <div className={styles.companyPanel}>
              <div className={styles.companyLogo}>{listing.companyName.slice(0, 1)}</div>
              <strong>{listing.companyName}</strong>
              {listing.companyVerificationStatus === 'APPROVED' && (
                <span>
                  <ShieldCheck size={13} /> 기업 신원 인증 완료
                </span>
              )}
              <p>기업 신원 인증과 배출권 보유 증빙은 별도의 검토 항목입니다.</p>
            </div>
          </Card>
          <Card>
            <div className={styles.actionPanel}>
              <strong>{listing.owned ? '내가 등록한 게시물' : '다른 기업의 거래 게시물'}</strong>
             {listing.owned ? (
              <>
                {listing.status === 'OPEN' && (
                  <Button onClick={() => navigate(`/my/listings/${id}/edit`)}>
                    게시물 수정 <ArrowRight size={12} />
                  </Button>
                )}
                <Button
                  variant="danger"
                  className={styles.deleteButton}
                  disabled={deleteListingMutation.isPending}
                  onClick={handleDelete}
                >
                  {deleteListingMutation.isPending ? '삭제 중...' : '게시물 삭제'}
                </Button>
              </>
            ) : (
              <>
                {listing.status === 'OPEN' && listing.visibility === 'PUBLIC' ? (
                  myRequestQuery.isPending ? (
                    <p>협의 요청 상태를 확인하는 중...</p>
                  ) : myRequestQuery.isError ? (
                    <p role="alert">협의 요청 상태를 불러오지 못했습니다.</p>
                  ) : myRequestQuery.data ? (
                    <p role="status">
                      {myRequestQuery.data.status === 'PENDING'
                        ? '협의 요청 대기 중입니다.'
                        : `협의 상태: ${myRequestQuery.data.status}`}
                    </p>
                  ) : (
                    <Button
                      disabled={requestMutation.isPending}
                      onClick={handleRequest}
                    >
                      {requestMutation.isPending ? '요청 중...' : '거래 협의 요청'}
                      <ArrowRight size={12} />
                    </Button>
                  )
                ) : (
                  <p>현재 협의를 요청할 수 없는 매물입니다.</p>
                )}

                {requestError && <p role="alert">{requestError}</p>}
              </>
            )}
            </div>
          </Card>
        </div>
      </div>
      <p className={styles.footnote}>
        조건 합의 완료는 실제 계약 체결·배출권 이전·대금 지급을 의미하지 않습니다.
      </p>
    </>
  );
}

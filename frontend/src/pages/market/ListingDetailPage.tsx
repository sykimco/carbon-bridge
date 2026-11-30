import { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';
import { isListingVisible } from '../../shared/listingVisibility';
import { DEMO_COMPANY, getNegotiationParticipants } from '../../shared/negotiationParticipants';
import { NegotiationRequestModal } from './NegotiationRequestModal';

import styles from './ListingDetailPage.module.css';
export function ListingDetailPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = Number(listingId);
  const { listings, negotiations, requestNegotiation, updateListing, deleteListing } =
    usePrototype();
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const listing = listings.find((item) => item.id === id);
  if (!listing || (!listing.owned && !isListingVisible(listing)))
    return (
      <EmptyState
        title="게시물을 찾을 수 없습니다"
        text="삭제되었거나 존재하지 않는 매물입니다."
        action={<Button onClick={() => navigate('/market')}>마켓으로 돌아가기</Button>}
      />
    );
  const request = () => {
    requestNegotiation(listing);
    setShowRequestModal(false);
    setRequestSent(true);
  };
  const existingRequest = negotiations.find(
    (item) =>
      item.listingId === listing.id &&
      item.status !== '종료' &&
      item.status !== '거절됨' &&
      getNegotiationParticipants(item, listing).requester === DEMO_COMPANY,
  );
  const close = () => {
    if (window.confirm('이 게시물의 모집을 종료할까요?'))
      updateListing(id, { status: '모집 종료' });
  };
  const remove = () => {
    if (window.confirm('이 게시물을 삭제할까요?')) {
      deleteListing(id);
      navigate('/my/listings');
    }
  };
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
        description={`등록일 ${listing.date} · 조회 가능한 거래 게시물`}
        action={
          <>
            <Badge tone={listing.status === '모집 중' ? 'green' : 'neutral'}>
              {listing.status}
            </Badge>
            {listing.visibility === '비공개' && <Badge tone="red">비공개</Badge>}
          </>
        }
      />
      {listing.owned && listing.visibility === '비공개' && (
        <div className={styles.moderationNotice}>
          <strong>관리자 비공개 게시물</strong>
          <p>현재 거래 마켓에 표시되지 않습니다.</p>
          <p>사유: {listing.moderationReason ?? '사유가 기록되지 않았습니다.'}</p>
        </div>
      )}
      {requestSent && (
        <div className={styles.requestNotice} role="status">
          협의 요청을 보냈습니다. 상대 기업의 수락 여부는 협의 목록에서 확인할 수 있습니다.
          <button onClick={() => navigate('/negotiations')}>협의 목록 보기</button>
        </div>
      )}
      <div className={styles.detailGrid}>
        <div className={styles.detailMain}>
          <Card>
            <CardHeader
              title="거래 조건"
              action={
                <Badge tone={listing.side === '매도' ? 'red' : 'green'}>{listing.side}</Badge>
              }
            />
            <div className={styles.conditionGrid}>
              <div>
                <span>거래 상품</span>
                <strong>KAU 할당배출권</strong>
              </div>
              <div>
                <span>대상 연도</span>
                <strong>{listing.vintage}년</strong>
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
                  {won(listing.price)} <small>/ t</small>
                </strong>
              </div>
            </div>
            <div className={styles.totalBar}>
              <span>희망 거래 총액</span>
              <strong>{won(listing.quantity * listing.price)}</strong>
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
              <div className={styles.companyLogo}>{listing.company.slice(0, 1)}</div>
              <strong>{listing.company}</strong>
              <span>
                <ShieldCheck size={13} /> 기업 신원 인증 완료
              </span>
              <p>기업 신원 인증과 배출권 보유 증빙은 별도의 검토 항목입니다.</p>
            </div>
          </Card>
          <Card>
            <div className={styles.actionPanel}>
              <strong>
                {listing.owned ? '내가 등록한 게시물' : '이 기업과 거래를 협의해 보세요'}
              </strong>
              <p>
                {listing.owned
                  ? '게시물과 협의 현황을 관리할 수 있습니다.'
                  : '협의 요청 후 1:1 협의실에서 거래 조건을 제안할 수 있습니다.'}
              </p>
              {listing.owned ? (
                <>
                  <Button onClick={() => navigate(`/my/listings/${id}/edit`)}>
                    게시물 수정 <ArrowRight size={12} />
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/negotiations')}>
                    관련 협의 보기
                  </Button>
                  {listing.status === '모집 중' && (
                    <Button variant="secondary" onClick={close}>
                      모집 종료
                    </Button>
                  )}
                  <Button variant="danger" onClick={remove}>
                    게시물 삭제
                  </Button>
                </>
              ) : (
                <Button
                  disabled={listing.status !== '모집 중'}
                  onClick={() =>
                    existingRequest ? navigate('/negotiations') : setShowRequestModal(true)
                  }
                >
                  {existingRequest ? '협의 현황 보기' : '거래 협의 요청'} <ArrowRight size={12} />
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
      <p className={styles.footnote}>
        조건 합의 완료는 실제 계약 체결·배출권 이전·대금 지급을 의미하지 않습니다.
      </p>
      {showRequestModal && (
        <NegotiationRequestModal
          listing={listing}
          onClose={() => setShowRequestModal(false)}
          onConfirm={request}
        />
      )}
    </>
  );
}

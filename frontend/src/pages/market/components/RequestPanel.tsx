import { Link } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { VerifiedMark } from '../../../components/ui/VerifiedMark';
import type { ListingResponse } from '../../../features/listings/listingApi';
import type { NegotiationRequest } from '../../../features/negotiations/negotiationApi';
import {
  useMyNegotiationRequest,
  useRequestNegotiation,
} from '../../../features/negotiations/negotiationQueries';

import styles from './ListingPanel.module.css';

/** 이미 요청한 매물이면 지금 상태와 다음에 갈 곳을 알려준다. */
function RequestStatus({
  request,
  listing,
}: {
  request: NegotiationRequest;
  listing: ListingResponse;
}) {
  const roomLink = (label: string) => (
    <Link
      className={styles.primary}
      to={`/negotiations/${request.id}`}
      state={{ returnTo: `/market/${listing.id}` }}
    >
      {label}
    </Link>
  );

  switch (request.status) {
    case 'PENDING':
      return (
        <>
          <strong>협의를 요청했습니다</strong>
          <p>{listing.companyName}에서 수락하면 협의방이 열립니다.</p>
          <Link className={styles.secondary} to="/negotiations?tab=requests">
            거래 협의에서 보기
          </Link>
        </>
      );
    case 'ACTIVE':
      return (
        <>
          <strong>협의 중인 매물입니다</strong>
          {roomLink('협의방 열기')}
        </>
      );
    case 'AGREED':
      return (
        <>
          <strong>조건에 합의한 매물입니다</strong>
          {roomLink('협의방 열기')}
        </>
      );
    case 'CLOSED':
      return (
        <>
          <strong>종료된 협의입니다</strong>
          {roomLink('지난 대화 보기')}
        </>
      );
    case 'REJECTED':
      return (
        <>
          <strong>협의 요청이 거절되었습니다</strong>
          <Link className={styles.secondary} to="/negotiations?tab=ended">
            거래 협의에서 보기
          </Link>
        </>
      );
  }
}

export function RequestPanel({ listing }: { listing: ListingResponse }) {
  const myRequest = useMyNegotiationRequest(listing.id, true);
  const requestMutation = useRequestNegotiation();
  const available = listing.status === 'OPEN' && listing.visibility === 'PUBLIC';

  const action = () => {
    if (myRequest.isPending) return <p>협의 요청 상태를 확인하는 중...</p>;
    if (myRequest.isError) return <p role="alert">협의 요청 상태를 불러오지 못했습니다.</p>;
    if (myRequest.data) return <RequestStatus request={myRequest.data} listing={listing} />;
    if (!available) return <p>모집이 끝나 협의를 요청할 수 없습니다.</p>;
    return (
      <>
        <Button
          className={styles.primary}
          disabled={requestMutation.isPending}
          onClick={() => requestMutation.mutate(listing.id)}
        >
          {requestMutation.isPending ? '요청 중...' : '협의 요청하기'}
        </Button>
        {requestMutation.isError && (
          <p className={styles.error} role="alert">
            요청하지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.
          </p>
        )}
        <p className={styles.help}>
          상대가 수락하면 협의방이 열리고, 그때부터 가격과 수량을 조율할 수 있습니다.
        </p>
      </>
    );
  };

  return (
    <aside className={`u-box ${styles.panel}`} aria-label="등록 기업">
      <div className={styles.company}>
        <span className={styles.initial} aria-hidden="true">
          {listing.companyName.slice(0, 1)}
        </span>
        <strong>
          {listing.companyName}
          {listing.companyVerificationStatus === 'APPROVED' && <VerifiedMark />}
        </strong>
      </div>
      <div className={styles.body}>{action()}</div>
    </aside>
  );
}

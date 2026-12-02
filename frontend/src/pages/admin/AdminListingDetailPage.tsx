import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { useAdminListing } from '../../features/admin/adminListingQueries';

import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';

import styles from './AdminListingDetailPage.module.css';

export function AdminListingDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const listingId = Number(id);
  const listingQuery = useAdminListing(listingId);

  if (!Number.isSafeInteger(listingId) || listingId <= 0) {
    return <p role="alert">올바르지 않은 게시물 번호입니다.</p>;
  }
  if (listingQuery.isPending) return <p>게시물을 불러오는 중...</p>;
  if (listingQuery.isError) {
    return (
      <EmptyState
        title="게시물을 찾을 수 없습니다"
        text="게시물 번호를 확인해 주세요."
        action={
          <Button onClick={() => navigate('/admin/listings')}>
            목록으로 돌아가기
          </Button>
        }
      />
    );
  }

  const listing = listingQuery.data;
  const isHidden = listing.visibility === 'HIDDEN';

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/admin/listings')}>
        <ArrowLeft size={13} /> 게시글 관리로 돌아가기
      </button>
      <PageHeading
        eyebrow={`LISTING / #${listing.id}`}
        title={listing.title}
        description={`등록 기업 ${listing.companyName} · 등록일 ${new Date(listing.createdAt).toLocaleDateString('ko-KR')}`}
        action={
          <div className={styles.badges}>
            <Badge tone={listing.status === 'OPEN' ? 'green' : 'neutral'}>
              {listing.status === 'OPEN' ? '모집 중' : '모집 종료'}
            </Badge>
            <Badge tone={isHidden ? 'red' : 'neutral'}>{isHidden ? '비공개' : '공개'}</Badge>
          </div>
        }
      />
      <div className={styles.grid}>
        <div className={styles.main}>
          <Card>
            <CardHeader title="게시물 정보" />
            <dl className={styles.details}>
              <div>
                <dt>등록 기업</dt>
                <dd>{listing.companyName}</dd>
              </div>
              <div>
                <dt>구분</dt>
                <dd>{listing.side === 'BUY' ? '매수' : '매도'}</dd>
              </div>
              <div>
                <dt>상품</dt>
                <dd>KAU {listing.vintageYear}</dd>
              </div>
              <div>
                <dt>수량</dt>
                <dd>{amount(listing.quantity)}tCO₂eq</dd>
              </div>
              <div>
                <dt>희망 단가</dt>
                <dd>{won(listing.unitPrice)} / t</dd>
              </div>
              <div>
                <dt>희망 총액</dt>
                <dd>{won(listing.quantity * listing.unitPrice)}</dd>
              </div>
              <div>
                <dt>모집 상태</dt>
                <dd>{listing.status === 'OPEN' ? '모집 중' : '모집 종료'}</dd>
              </div>
              <div>
                <dt>공개 상태</dt>
                <dd>{isHidden ? '비공개' : '공개'}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="거래 설명" />
            <p className={styles.description}>{listing.description}</p>
          </Card>
        </div>
        {isHidden && listing.moderationReason && (
          <div className={styles.aside}>
            <Card>
              <CardHeader title="비공개 사유" />
              <p className={styles.description}>{listing.moderationReason}</p>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}

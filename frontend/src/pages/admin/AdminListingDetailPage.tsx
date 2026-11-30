import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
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
  const { listings, hideListing, restoreListing } = usePrototype();
  const [reason, setReason] = useState('');
  const listing = listings.find((item) => item.id === Number(id));

  if (!listing) {
    return (
      <EmptyState
        title="게시물을 찾을 수 없습니다"
        text="삭제되었거나 존재하지 않는 게시물입니다."
        action={<Button onClick={() => navigate('/admin/listings')}>목록으로 돌아가기</Button>}
      />
    );
  }

  const isHidden = listing.visibility === '비공개';
  const handleHide = () => {
    if (!reason.trim()) return;
    hideListing(listing.id, reason);
    setReason('');
  };
  const handleRestore = () => restoreListing(listing.id);

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/admin/listings')}>
        <ArrowLeft size={13} /> 게시글 관리로 돌아가기
      </button>
      <PageHeading
        eyebrow={`LISTING / #${listing.id}`}
        title={listing.title}
        description={`등록 기업 ${listing.company} · 등록일 ${listing.date}`}
        action={
          <div className={styles.badges}>
            <Badge tone={listing.status === '모집 중' ? 'green' : 'neutral'}>
              {listing.status}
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
                <dd>{listing.company}</dd>
              </div>
              <div>
                <dt>구분</dt>
                <dd>{listing.side}</dd>
              </div>
              <div>
                <dt>상품</dt>
                <dd>KAU {listing.vintage}</dd>
              </div>
              <div>
                <dt>수량</dt>
                <dd>{amount(listing.quantity)}tCO₂eq</dd>
              </div>
              <div>
                <dt>희망 단가</dt>
                <dd>{won(listing.price)} / t</dd>
              </div>
              <div>
                <dt>희망 총액</dt>
                <dd>{won(listing.quantity * listing.price)}</dd>
              </div>
              <div>
                <dt>모집 상태</dt>
                <dd>{listing.status}</dd>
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
          <Card>
            <CardHeader title="관리 조치 이력" subtitle="이 브라우저의 데모 데이터에 저장됩니다." />
            {listing.moderationHistory?.length ? (
              <ol className={styles.history}>
                {[...listing.moderationHistory].reverse().map((action, index) => (
                  <li key={`${action.at}-${index}`}>
                    <div>
                      <Badge tone={action.action === '비공개' ? 'red' : 'green'}>
                        {action.action === '비공개' ? '비공개' : '복구'}
                      </Badge>
                      <time dateTime={action.at}>
                        {new Date(action.at).toLocaleString('ko-KR')}
                      </time>
                    </div>
                    {action.reason && <p>{action.reason}</p>}
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.emptyHistory}>아직 관리 조치 이력이 없습니다.</p>
            )}
          </Card>
        </div>
        <div className={styles.aside}>
          <Card>
            <CardHeader title="공개 상태 관리" />
            <div className={styles.actionPanel}>
              <p>관리자 비공개는 마켓 노출만 변경합니다. 모집 상태와 거래 조건은 유지됩니다.</p>
              {isHidden ? (
                <>
                  <div className={styles.currentReason}>
                    <strong>비공개 사유</strong>
                    <span>{listing.moderationReason ?? '사유가 기록되지 않았습니다.'}</span>
                  </div>
                  <Button onClick={handleRestore}>게시물 공개 복구</Button>
                </>
              ) : (
                <>
                  <label htmlFor="moderation-reason">비공개 사유</label>
                  <textarea
                    id="moderation-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="등록 기업에게 표시할 비공개 사유를 입력하세요."
                    rows={5}
                  />
                  <Button variant="danger" disabled={!reason.trim()} onClick={handleHide}>
                    게시물 비공개
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

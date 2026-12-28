import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatSummary } from '../../components/ui/StatSummary';
import type { ListingResponse } from '../../features/listings/listingApi';
import { useMyListings } from '../../features/listings/listingQueries';

import { DeleteListingDialog } from './components/DeleteListingDialog';
import { MyListingRows } from './components/MyListingRows';
import { useListingNegotiations } from './useListingNegotiations';

import styles from './MyListingsPage.module.css';

const tabs = [
  { label: '전체', status: '', empty: '등록한 매물이 없습니다' },
  { label: '모집 중', status: 'OPEN', empty: '모집 중인 매물이 없습니다' },
  { label: '모집 종료', status: 'CLOSED', empty: '모집이 끝난 매물이 없습니다' },
] as const;

export default function MyListingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: mine = [], isPending, isError } = useMyListings();
  const negotiationsOf = useListingNegotiations();
  const [deleting, setDeleting] = useState<ListingResponse | null>(null);

  if (isPending) return <p>내 매물 불러오는 중...</p>;
  if (isError) return <p role="alert">내 매물을 불러오지 못했습니다.</p>;

  const tab = tabs.find((item) => item.status === searchParams.get('status')) ?? tabs[0];
  const inTab = (status: string) => (status ? mine.filter((item) => item.status === status) : mine);
  const visible = inTab(tab.status);

  const open = inTab('OPEN');
  const hidden = open.filter((item) => item.visibility === 'HIDDEN').length;
  const countRooms = (kind: 'requests' | 'active') =>
    negotiationsOf
      ? `${mine.reduce((sum, item) => sum + negotiationsOf(item.id)[kind].length, 0)}건`
      : '—';

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <h1>내 거래 관리</h1>
        <Button className={styles.registerButton} onClick={() => navigate('/my/listings/new')}>
          매물 등록
        </Button>
      </header>

      <StatSummary
        stats={[
          {
            label: '모집 중',
            value: `${open.length}건`,
            meta: `공개 ${open.length - hidden} · 비공개 ${hidden}`,
          },
          {
            label: '받은 협의 요청',
            value: countRooms('requests'),
            meta: '답변을 기다리는 요청',
          },
          { label: '진행 중인 협의', value: countRooms('active'), meta: '내 매물 기준' },
          {
            label: '모집 종료',
            value: `${mine.length - open.length}건`,
            meta: '조건 합의 완료',
          },
        ]}
      />

      <Card>
        <div className={styles.tabs} role="group" aria-label="모집 상태">
          {tabs.map((item) => (
            <button
              key={item.label}
              type="button"
              className={item === tab ? styles.selected : ''}
              aria-pressed={item === tab}
              onClick={() =>
                setSearchParams(item.status ? { status: item.status } : {}, { replace: true })
              }
            >
              {item.label} {inTab(item.status).length}
            </button>
          ))}
        </div>
        {visible.length > 0 ? (
          <MyListingRows
            listings={visible}
            negotiationsOf={negotiationsOf}
            onEdit={(listing) => navigate(`/my/listings/${listing.id}/edit`)}
            onDelete={setDeleting}
          />
        ) : (
          <EmptyState
            title={tab.empty}
            text="매물을 등록하면 이곳에서 협의 현황을 볼 수 있습니다."
          />
        )}
      </Card>

      {deleting && (
        <DeleteListingDialog
          key={deleting.id}
          listing={deleting}
          negotiations={negotiationsOf?.(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

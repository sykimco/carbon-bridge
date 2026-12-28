import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatSummary } from '../../components/ui/StatSummary';
import type { NegotiationSummary } from '../../features/negotiations/negotiationApi';
import { useMyNegotiations } from '../../features/negotiations/negotiationQueries';

import { NegotiationRequestDialog } from './component/NegotiationRequestDialog';
import { NegotiationRows } from './component/NegotiationRows';

import styles from './NegotiationsPage.module.css';

type Status = NegotiationSummary['status'];

const tabs: { key: string; label: string; statuses: Status[] }[] = [
  { key: '', label: '전체', statuses: ['PENDING', 'ACTIVE', 'AGREED', 'REJECTED', 'CLOSED'] },
  { key: 'active', label: '협의 중', statuses: ['ACTIVE'] },
  { key: 'requests', label: '요청', statuses: ['PENDING'] },
  { key: 'agreed', label: '합의 완료', statuses: ['AGREED'] },
  { key: 'ended', label: '거절·종료', statuses: ['REJECTED', 'CLOSED'] },
];

export function NegotiationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: negotiations = [], isPending, isError } = useMyNegotiations();
  const [query, setQuery] = useState('');
  const [openRequest, setOpenRequest] = useState<NegotiationSummary | null>(null);

  if (isPending) return <p>협의 목록을 불러오는 중...</p>;
  if (isError) return <p role="alert">협의 목록을 불러오지 못했습니다.</p>;

  const search = query.trim().toLowerCase();
  const matched = negotiations.filter((item) =>
    `${item.counterpartyCompanyName} ${item.listingTitle}`.toLowerCase().includes(search),
  );
  const tab = tabs.find((item) => item.key === searchParams.get('tab')) ?? tabs[0];
  const inTab = (statuses: Status[]) => matched.filter((item) => statuses.includes(item.status));
  const visible = inTab(tab.statuses);
  const count = (status: Status, requester?: boolean) =>
    `${
      negotiations.filter(
        (item) =>
          item.status === status && (requester === undefined || item.requester === requester),
      ).length
    }건`;

  return (
    <div className={styles.page}>
      <h1>거래 협의</h1>

      <StatSummary
        stats={[
          { label: '협의 중', value: count('ACTIVE'), meta: '조건을 주고받는 협의' },
          { label: '받은 요청', value: count('PENDING', false), meta: '수락하거나 거절할 요청' },
          { label: '보낸 요청', value: count('PENDING', true), meta: '상대가 아직 수락 전' },
          { label: '합의 완료', value: count('AGREED'), meta: '누적' },
        ]}
      />

      <Card>
        <div className={styles.bar}>
          <div className={styles.tabs} role="group" aria-label="협의 상태">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item === tab ? styles.selected : ''}
                aria-pressed={item === tab}
                onClick={() =>
                  setSearchParams(item.key ? { tab: item.key } : {}, { replace: true })
                }
              >
                {item.label} {inTab(item.statuses).length}
              </button>
            ))}
          </div>
          <input
            className={styles.search}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="상대 기업, 매물 검색"
            aria-label="협의 검색"
          />
        </div>
        {visible.length > 0 ? (
          <NegotiationRows negotiations={visible} onOpenRequest={setOpenRequest} />
        ) : (
          <EmptyState
            title={negotiations.length ? '조건에 맞는 협의가 없습니다' : '협의가 없습니다'}
            text="거래 마켓에서 매물을 골라 협의를 요청해 보세요."
          />
        )}
      </Card>

      {openRequest && (
        <NegotiationRequestDialog
          key={openRequest.id}
          request={openRequest}
          onClose={() => setOpenRequest(null)}
        />
      )}
    </div>
  );
}

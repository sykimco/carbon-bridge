import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePrototype } from '../../app/PrototypeContext';
import { Badge, Button, Card, EmptyState, PageHeading } from '../../components/ui/Ui';
import type { Negotiation } from '../../shared/types';
import styles from './NegotiationsPage.module.css';

const tone = (status: Negotiation['status']) =>
  status === '합의 완료'
    ? 'purple'
    : status === '협의 중'
      ? 'green'
      : status === '요청 대기'
        ? 'amber'
        : 'neutral';
export function NegotiationsPage() {
  const navigate = useNavigate();
  const { negotiations, listings } = usePrototype();
  const [tab, setTab] = useState('전체');
  const [query, setQuery] = useState('');
  const rooms = negotiations.filter(
    (item) =>
      (tab === '전체' || item.status === tab) &&
      `${item.company} ${listings.find((x) => x.id === item.listingId)?.title || ''}`.includes(
        query,
      ),
  );
  return (
    <>
      <PageHeading
        eyebrow="NEGOTIATIONS"
        title="거래 협의"
        description="기업별 협의 요청과 진행 상태를 확인하세요."
      />
      <Card>
        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {['전체', '요청 대기', '협의 중', '합의 완료', '종료'].map((value) => (
              <button
                key={value}
                className={tab === value ? styles.tabActive : ''}
                onClick={() => setTab(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className={styles.search}>
            <Search size={13} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="기업 또는 거래 검색"
              aria-label="협의 검색"
            />
          </div>
        </div>
        <div className={styles.listHeader}>
          <span>전체 협의 {rooms.length}건</span>
          <span>최근 활동 순</span>
        </div>
        {rooms.length ? (
          rooms.map((room) => {
            const listing = listings.find((item) => item.id === room.listingId);
            return (
              <button
                key={room.id}
                className={styles.roomRow}
                onClick={() => navigate(`/negotiations/${room.id}`)}
              >
                <span className={styles.roomAvatar}>{room.company.slice(0, 1)}</span>
                <span className={styles.roomContent}>
                  <span className={styles.roomTitle}>
                    <strong>{room.company}</strong>
                    <Badge tone={tone(room.status)}>{room.status}</Badge>
                    {room.unread > 0 && <i>{room.unread}</i>}
                  </span>
                  <span className={styles.roomListing}>
                    KAU {listing?.vintage || 2025} · {listing?.title || '거래 게시물'}
                  </span>
                  <span className={styles.roomMessage}>{room.messages.at(-1)?.text}</span>
                </span>
                <span className={styles.roomRight}>
                  {room.updated}
                  <ArrowRight size={14} />
                </span>
              </button>
            );
          })
        ) : (
          <EmptyState
            title="협의가 없습니다"
            text="거래 마켓에서 기업에 협의를 요청해 보세요."
            action={<Button onClick={() => navigate('/market')}>거래 마켓 보기</Button>}
          />
        )}
      </Card>
      <p className={styles.footnote}>
        협의 목록은 화면 전체 폭으로 제공됩니다. 개별 협의실에서 거래 조건과 메시지를 확인할 수
        있습니다.
      </p>
    </>
  );
}

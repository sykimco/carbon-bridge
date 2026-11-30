import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import {
  DEMO_COMPANY,
  getNegotiationOtherCompany,
  getNegotiationParticipants,
} from '../../shared/negotiationParticipants';
import type { Negotiation } from '../../shared/types';

import styles from './NegotiationsPage.module.css';

const tabs = ['전체', '받은 요청', '보낸 요청', '협의 중', '합의 완료', '거절됨', '종료'] as const;
type Tab = (typeof tabs)[number];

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
  const { negotiations, listings, previewCompany, setPreviewCompany, respondToNegotiation } =
    usePrototype();
  const [tab, setTab] = useState<Tab>('전체');
  const [query, setQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const companies = Array.from(
    new Set([
      DEMO_COMPANY,
      ...negotiations.flatMap((room) => {
        const listing = listings.find((item) => item.id === room.listingId);
        if (!listing) return [];
        const { requester, recipient } = getNegotiationParticipants(room, listing);
        return [requester, recipient];
      }),
    ]),
  );
  const rooms = negotiations.filter((room) => {
    const listing = listings.find((item) => item.id === room.listingId);
    if (!listing) return false;
    const { requester, recipient } = getNegotiationParticipants(room, listing);
    if (previewCompany !== requester && previewCompany !== recipient) return false;
    const matchesTab =
      tab === '전체' ||
      (tab === '받은 요청' && room.status === '요청 대기' && previewCompany === recipient) ||
      (tab === '보낸 요청' && room.status === '요청 대기' && previewCompany === requester) ||
      room.status === tab;
    return (
      matchesTab &&
      `${getNegotiationOtherCompany(room, listing, previewCompany)} ${listing.title}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase())
    );
  });

  const rejectRequest = () => {
    if (rejectingId === null) return;
    respondToNegotiation(rejectingId, 'reject', rejectionReason);
    setRejectingId(null);
    setRejectionReason('');
  };

  return (
    <>
      <PageHeading
        eyebrow="NEGOTIATIONS"
        title="거래 협의"
        description="받은 요청을 수락하거나 거절하고, 진행 중인 협의를 확인하세요."
      />
      {import.meta.env.DEV && (
        <div className={styles.previewBar}>
          <span>시연용 기업 화면</span>
          <select
            value={previewCompany}
            onChange={(event) => {
              setPreviewCompany(event.target.value);
              setTab('전체');
            }}
            aria-label="시연용 기업 선택"
          >
            {companies.map((company) => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>
          <small>실제 로그인이나 상대 기업의 응답이 아닙니다.</small>
        </div>
      )}
      <Card>
        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {tabs.map((value) => (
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="기업 또는 거래 검색"
              aria-label="협의 검색"
            />
          </div>
        </div>
        <div className={styles.listHeader}>
          <span>협의 및 요청 {rooms.length}건</span>
          <span>최근 활동 순</span>
        </div>
        {rooms.length ? (
          rooms.map((room) => {
            const listing = listings.find((item) => item.id === room.listingId);
            if (!listing) return null;
            const { requester, recipient } = getNegotiationParticipants(room, listing);
            const incoming = room.status === '요청 대기' && previewCompany === recipient;
            const otherCompany = getNegotiationOtherCompany(room, listing, previewCompany);
            const canOpenRoom = room.status !== '요청 대기' && room.status !== '거절됨';

            return (
              <div className={styles.roomRow} key={room.id}>
                <span className={styles.roomAvatar}>{otherCompany.slice(0, 1)}</span>
                <div className={styles.roomContent}>
                  <span className={styles.roomTitle}>
                    <strong>{otherCompany}</strong>
                    <Badge tone={tone(room.status)}>{room.status}</Badge>
                    {room.status === '요청 대기' && (
                      <small>{previewCompany === requester ? '보낸 요청' : '받은 요청'}</small>
                    )}
                    {room.unread > 0 && <i>{room.unread}</i>}
                  </span>
                  <span className={styles.roomListing}>
                    KAU {listing.vintage} · {listing.title}
                  </span>
                  <span className={styles.roomMessage}>
                    {room.status === '요청 대기'
                      ? incoming
                        ? '협의 요청이 도착했습니다. 수락하면 채팅과 조건 제안이 열립니다.'
                        : '상대 기업의 수락을 기다리고 있습니다.'
                      : room.status === '거절됨'
                        ? `협의 요청이 거절되었습니다.${room.rejectionReason ? ` 사유: ${room.rejectionReason}` : ''}`
                        : room.messages.at(-1)?.text}
                  </span>
                </div>
                <div className={styles.roomRight}>
                  <span>{room.updated}</span>
                  {incoming ? (
                    <div className={styles.requestActions}>
                      <Button onClick={() => respondToNegotiation(room.id, 'accept')}>수락</Button>
                      <Button variant="secondary" onClick={() => setRejectingId(room.id)}>
                        거절
                      </Button>
                    </div>
                  ) : canOpenRoom ? (
                    <button
                      className={styles.openRoom}
                      onClick={() =>
                        navigate(`/negotiations/${room.id}`, {
                          state: { returnTo: '/negotiations' },
                        })
                      }
                      aria-label={`${otherCompany} 협의실 열기`}
                    >
                      협의실 열기 <ArrowRight size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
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
      {rejectingId !== null && (
        <div className={styles.modalBackdrop} onMouseDown={() => setRejectingId(null)}>
          <div
            className={styles.rejectModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="reject-title">협의 요청을 거절하시겠습니까?</h2>
            <p>거절된 요청은 이력에 남고 협의실은 열리지 않습니다.</p>
            <label htmlFor="rejection-reason">거절 사유 (선택)</label>
            <textarea
              id="rejection-reason"
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              rows={3}
              placeholder="요청 기업에게 전달할 사유를 입력하세요."
            />
            <div className={styles.modalActions}>
              <Button variant="secondary" onClick={() => setRejectingId(null)}>
                돌아가기
              </Button>
              <Button variant="danger" onClick={rejectRequest}>
                요청 거절
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import type { NegotiationSummary } from '../../features/negotiations/negotiationApi';
import {
  useAcceptNegotiation,
  useCancelNegotiation,
  useMyNegotiations,
  useRejectNegotiation,
} from '../../features/negotiations/negotiationQueries';

import styles from './NegotiationsPage.module.css';

const tabs = ['전체', '받은 요청', '보낸 요청', '협의 중', '합의 완료', '거절됨', '종료'] as const;
type Tab = (typeof tabs)[number];
type Status = NegotiationSummary['status'];

const statusLabel: Record<Status, string> = {
  PENDING: '요청 대기',
  ACTIVE: '협의 중',
  REJECTED: '거절됨',
  AGREED: '합의 완료',
  CLOSED: '종료',
};

function statusTone(status: Status): 'amber' | 'green' | 'purple' | 'neutral' {
  if (status === 'PENDING') return 'amber';
  if (status === 'ACTIVE') return 'green';
  if (status === 'AGREED') return 'purple';
  return 'neutral';
}

function matchesTab(room: NegotiationSummary, tab: Tab): boolean {
  if (tab === '전체') return true;
  if (tab === '받은 요청') return room.status === 'PENDING' && !room.requester;
  if (tab === '보낸 요청') return room.status === 'PENDING' && room.requester;
  return statusLabel[room.status] === tab;
}

export function NegotiationsPage() {
  const navigate = useNavigate();
  const { data: negotiations = [], isPending, isError } = useMyNegotiations();
  const acceptMutation = useAcceptNegotiation();
  const rejectMutation = useRejectNegotiation();
  const cancelMutation = useCancelNegotiation();
  const [tab, setTab] = useState<Tab>('전체');
  const [query, setQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState('');

  const search = query.trim().toLocaleLowerCase();
  const rooms = negotiations.filter(
    (room) =>
      matchesTab(room, tab) &&
      `${room.counterpartyCompanyName} ${room.listingTitle}`
        .toLocaleLowerCase()
        .includes(search),
  );
  const actionPending =
    acceptMutation.isPending || rejectMutation.isPending || cancelMutation.isPending;

  const acceptRequest = async (id: number) => {
    setActionError('');
    try {
      await acceptMutation.mutateAsync(id);
    } catch {
      setActionError('협의 요청을 수락하지 못했습니다. 목록을 새로고침해 주세요.');
    }
  };

  const cancelRequest = async (id: number) => {
    if (!window.confirm('협의 요청을 취소할까요?')) return;
    setActionError('');
    try {
      await cancelMutation.mutateAsync(id);
    } catch {
      setActionError('협의 요청을 취소하지 못했습니다. 목록을 새로고침해 주세요.');
    }
  };

  const rejectRequest = async () => {
    if (rejectingId === null) return;
    setActionError('');
    try {
      await rejectMutation.mutateAsync({ id: rejectingId, reason: rejectionReason });
      setRejectingId(null);
      setRejectionReason('');
    } catch {
      setActionError('협의 요청을 거절하지 못했습니다. 목록을 새로고침해 주세요.');
    }
  };

  if (isPending) return <p>협의 목록을 불러오는 중...</p>;
  if (isError) return <p role="alert">협의 목록을 불러오지 못했습니다.</p>;

  return (
    <>
      <PageHeading
        eyebrow="NEGOTIATIONS"
        title="거래 협의"
        description="받은 요청을 수락하거나 거절하고, 보낸 요청을 확인하세요."
      />
      {actionError && <p role="alert">{actionError}</p>}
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
            const incoming = room.status === 'PENDING' && !room.requester;
            const outgoing = room.status === 'PENDING' && room.requester;
            const otherCompany = room.counterpartyCompanyName;

            return (
              <div className={styles.roomRow} key={room.id}>
                <span className={styles.roomAvatar}>{otherCompany.slice(0, 1)}</span>
                <div className={styles.roomContent}>
                  <span className={styles.roomTitle}>
                    <strong>{otherCompany}</strong>
                    <Badge tone={statusTone(room.status)}>{statusLabel[room.status]}</Badge>
                    {room.status === 'PENDING' && (
                      <small>{room.requester ? '보낸 요청' : '받은 요청'}</small>
                    )}
                  </span>
                  <span className={styles.roomListing}>
                    KAU {room.vintageYear} · {room.listingTitle}
                  </span>
                  <span className={styles.roomMessage}>
                    {incoming
                      ? '협의 요청이 도착했습니다. 수락하거나 거절할 수 있습니다.'
                      : outgoing
                        ? '상대 기업의 응답을 기다리고 있습니다.'
                        : room.status === 'REJECTED'
                          ? `협의 요청이 거절되었습니다.${room.rejectionReason ? ` 사유: ${room.rejectionReason}` : ''}`
                          : room.status === 'ACTIVE'
                            ? '협의 요청이 수락되었습니다. 채팅방에서 대화를 시작할 수 있습니다.'
                            : room.status === 'AGREED'
                              ? '거래 조건에 합의했습니다. 채팅방에서 대화를 계속할 수 있습니다.'
                              : statusLabel[room.status]}
                  </span>
                </div>
                <div className={styles.roomRight}>
                  <span>{new Date(room.updatedAt).toLocaleString('ko-KR')}</span>
                  {incoming && (
                    <div className={styles.requestActions}>
                      <Button disabled={actionPending} onClick={() => void acceptRequest(room.id)}>
                        수락
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={actionPending}
                        onClick={() => setRejectingId(room.id)}
                      >
                        거절
                      </Button>
                    </div>
                  )}
                  {outgoing && (
                    <Button
                      variant="danger"
                      disabled={actionPending}
                      onClick={() => void cancelRequest(room.id)}
                    >
                      요청 취소
                    </Button>
                  )}
                  {(room.status === 'ACTIVE' || room.status === 'AGREED') && (
                    <Button onClick={() => navigate(`/negotiations/${room.id}`)}>
                      채팅방 열기
                    </Button>
                  )}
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
              maxLength={500}
              placeholder="요청 기업에게 전달할 사유를 입력하세요."
            />
            <div className={styles.modalActions}>
              <Button variant="secondary" onClick={() => setRejectingId(null)}>
                돌아가기
              </Button>
              <Button variant="danger" disabled={actionPending} onClick={() => void rejectRequest()}>
                요청 거절
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

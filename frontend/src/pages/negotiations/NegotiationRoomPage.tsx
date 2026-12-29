import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { VerifiedMark } from '../../components/ui/VerifiedMark';
import { Dialog, DialogActions } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { useChatMessages, useChatRoom } from '../../features/chat/chatQueries';
import { useChatSocket } from '../../features/chat/useChatSocket';
import { useMyModerationRestrictions } from '../../features/moderation/moderationQueries';
import {
  useMarkRoomMessagesRead,
  useMarkNotificationRead,
  useMarkRoomProposalsRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import { productCode } from '../market/marketFilters';
import { useProposals,useSubmitProposal } from '../../features/negotiations/proposalQueries';
import { useConsentState, useGiveConsent } from '../../features/negotiations/consentQueries';
import { useNegotiationEvents } from '../../features/negotiations/useNegotiationEvents';
import { ChatPanel } from './component/ChatPanel';
import { TermsConfirmDialog, TermsList } from './component/TermsConfirmDialog';
import { TermsPanel } from './component/TermsPanel';
import { getReportContextRequirement, submitReport } from '../../features/reports/reportApi';
import { violationText } from '../../features/reports/reportLabels';
import { ReportModal } from './component/ReportModal';
import { ModerationAppealDialog } from './component/ModerationAppealDialog';
import styles from './NegotiationRoomPage.module.css';

const appealDecisionLabels = {
  UPHELD: '판정 유지',
  CHANGED: '판정 변경',
  OVERTURNED: '판정 취소',
} as const;

export function NegotiationRoomPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const validId = Number.isSafeInteger(roomId) && roomId > 0;
  const roomQuery = useChatRoom(roomId);
  const restrictions = useMyModerationRestrictions(roomQuery.data?.myCompanyId);
  const activeRestriction = (restrictions.data ?? [])
    .filter((item) => item.active)
    .sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt))[0];
  const tradingRestricted = activeRestriction !== undefined;
  const messagesQuery = useChatMessages(roomId, !!roomQuery.data);
  const unreadQuery = useUnreadNotifications(!!roomQuery.data);
  const markRoomRead = useMarkRoomMessagesRead();
  const markProposalsRead = useMarkRoomProposalsRead();
  const markConsentNoticeRead = useMarkNotificationRead();
  const proposalsQuery = useProposals(roomId, !!roomQuery.data);
  const submitProposal = useSubmitProposal(roomId);
  const consentQuery = useConsentState(roomId, !!roomQuery.data);
  const giveConsent = useGiveConsent(roomId);
  const [confirmTerms, setConfirmTerms] = useState<{
    quantity: number;
    unitPrice: string;
  } | null>(null);

  const [toast, setToast] = useState('');
  const [newProposalNotice, setNewProposalNotice] = useState(false);
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const [consentError, setConsentError] = useState('');
  const [confirmingConsent, setConfirmingConsent] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [appealRestrictionId, setAppealRestrictionId] = useState<number | null>(null);

  useEffect(() => {
    if (tradingRestricted) {
      setConfirmTerms(null);
      setConfirmingConsent(false);
    }
  }, [tradingRestricted]);

  const reportContext = useQuery({
    queryKey: ['report-context', roomId, messagesQuery.data?.at(-1)?.id],
    queryFn: () => getReportContextRequirement(roomId),
    enabled: reportModalOpen,
    retry: false,
  });
  const reportMutation = useMutation({
    mutationFn: (request: Parameters<typeof submitReport>[1]) => submitReport(roomId, request),
  });

  useNegotiationEvents(
    roomId,
    roomQuery.data?.listingId,
    roomQuery.data?.myCompanyId,
    () => setNewProposalNotice(true),
    () => {
      setNewProposalNotice(false);
      setShowAgreementModal(true);
    },
    () => setToast(`${roomQuery.data?.counterpartyCompanyName ?? '상대'} 기업이 거래 조건에 동의했습니다.`),
  );

  const proposals = proposalsQuery.data ?? [];

  const myLatest = [...proposals]
      .reverse()
      .find((item) => item.proposerCompanyId === roomQuery.data?.myCompanyId);

  const theirLatest = [...proposals]
      .reverse()
      .find((item) => item.proposerCompanyId !== roomQuery.data?.myCompanyId);

  const lastRequestedBatch = useRef('');
  const lastProposalReadBatch = useRef('');
  const lastConsentReadId = useRef<number | null>(null);
  const initializedRoomIdRef = useRef<number | null>(null);
  const { connected, connectionError, send } = useChatSocket(
    roomId,
    roomQuery.data?.status === 'ACTIVE' || roomQuery.data?.status === 'AGREED',
  );
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');

  useEffect(() => {
    const room = roomQuery.data;

    // 협의방 정보와 제안 이력이 모두 준비되어야 초기화
    if (!room ||room.id !== roomId ||!proposalsQuery.isSuccess) {
      return;
    }

    // 같은 협의방에서는 한 번만 초기화
    if (initializedRoomIdRef.current === roomId) {
      return;
    }

    // 내 최신 제안이 있으면 그 값을 사용
    // 없으면 원본 매물의 수량과 단가를 사용
    setQuantity(
      String(myLatest?.quantity ?? room.listingQuantity)
    );

    setPrice(
      String(Number(myLatest?.unitPrice ?? room.listingUnitPrice))
    );

    initializedRoomIdRef.current = roomId;

  }, [
    roomId,
    roomQuery.data,
    proposalsQuery.isSuccess,
    myLatest?.quantity,
    myLatest?.unitPrice,
  ]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const notice = unreadQuery.data?.find(
      (item) => (item.type === 'CONSENT_GIVEN' || item.type === 'AGREEMENT_COMPLETED') && item.roomId === roomId,
    );
    if (!notice || markConsentNoticeRead.isPending || lastConsentReadId.current === notice.id) return;
    lastConsentReadId.current = notice.id;
    markConsentNoticeRead.mutate(notice.id, {
      onError: () => { lastConsentReadId.current = null; },
    });
  }, [roomId, unreadQuery.data, markConsentNoticeRead.isPending, markConsentNoticeRead.mutate]);

  useEffect(() => {
    if (
      !validId ||
      !messagesQuery.isSuccess ||
      !unreadQuery.isSuccess ||
      markRoomRead.isPending
    ) {
      return;
    }


    const visibleIds = new Set(messagesQuery.data.map((item) => item.id));
    const messageIds = unreadQuery.data
      .filter(
        (item) =>
          item.type === 'CHAT_MESSAGE' &&
          item.roomId === roomId &&
          item.chatMessageId !== null &&
          visibleIds.has(item.chatMessageId),
      )
      .map((item) => item.chatMessageId as number);

    if (messageIds.length === 0) {
      lastRequestedBatch.current = '';
      return;
    }

    const batch = `${roomId}:${messageIds.join(',')}`;
    if (lastRequestedBatch.current === batch) return;
    lastRequestedBatch.current = batch;

    markRoomRead.mutate(
      { roomId, messageIds },
      {
        onError: () => {
          lastRequestedBatch.current = '';
        },
      },
    );
  }, [
    roomId,
    validId,
    messagesQuery.isSuccess,
    messagesQuery.data,
    unreadQuery.isSuccess,
    unreadQuery.data,
    markRoomRead.isPending,
    markRoomRead.mutate,
  ]);

  useEffect(() => {
    if (
      !validId ||
      !proposalsQuery.isSuccess ||
      !unreadQuery.isSuccess ||
      newProposalNotice ||
      markProposalsRead.isPending
    ) {
      return;
    }

    const visibleIds = new Set(proposalsQuery.data.map((item) => item.id));
    const proposalIds = unreadQuery.data
      .filter(
        (item) =>
          item.type === 'PROPOSAL_SUBMITTED' &&
          item.roomId === roomId &&
          item.proposalId !== null &&
          visibleIds.has(item.proposalId),
      )
      .map((item) => item.proposalId as number);

    if (proposalIds.length === 0) {
      lastProposalReadBatch.current = '';
      return;
    }

    const batch = `${roomId}:${proposalIds.join(',')}`;
    if (lastProposalReadBatch.current === batch) return;
    lastProposalReadBatch.current = batch;
    markProposalsRead.mutate(
      { roomId, proposalIds },
      { onError: () => { lastProposalReadBatch.current = ''; } },
    );
  }, [
    roomId,
    validId,
    proposalsQuery.isSuccess,
    proposalsQuery.data,
    unreadQuery.isSuccess,
    unreadQuery.data,
    newProposalNotice,
    markProposalsRead.isPending,
    markProposalsRead.mutate,
  ]);

  function submitTerms() {
    if (tradingRestricted) return;

    const parsedQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(parsedQuantity) ||
      parsedQuantity <= 0 ||
      !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(price) ||
      Number(price) <= 0
    ) {
      setProposalError('수량은 양의 정수, 단가는 양의 금액으로 입력해 주세요.');
      return;
    }

    setProposalError('');
    setConfirmTerms({
      quantity: parsedQuantity,
      unitPrice: price,
    });
  }

  function confirmProposal() {
    if (tradingRestricted || !confirmTerms) return;

    submitProposal.mutate(
      {
        quantity: confirmTerms.quantity,
        unitPrice: confirmTerms.unitPrice,
      },
      {
        onSuccess: () => {
          setQuantity(String(confirmTerms.quantity));
          setPrice(confirmTerms.unitPrice);
          setConfirmTerms(null);
          setProposalError('');
          setToast('거래 조건을 전송했습니다.');
        },
        onError: () => {
          setProposalError('제안 전송에 실패했습니다. 다시 시도해 주세요.');
        },
      },
    );
  }

  function consentToTerms() {
    if (tradingRestricted || !myLatest || !theirLatest || !consentQuery.data?.termsMatch) return;
    setConsentError('');
    giveConsent.mutate(
      { ownProposalId: myLatest.id, otherProposalId: theirLatest.id },
      {
        onSuccess: (result) => {
          setConfirmingConsent(false);
          if (result.agreed) {
            setNewProposalNotice(false);
            setShowAgreementModal(true);
          }
          setToast(
            result.agreed
              ? '조건 합의가 완료되었습니다.'
              : '상대 조건에 동의했습니다. 상대방의 동의를 기다립니다.',
          );
        },
        onError: () => {
          setConsentError('동의에 실패했습니다. 최신 제안을 다시 확인해 주세요.');
          void proposalsQuery.refetch();
          void consentQuery.refetch();
        },
      },
    );
  }

  if (!validId) {
    return <p role="alert">올바르지 않은 협의실 번호입니다.</p>;
  }
  if (roomQuery.isPending) return <p>협의실을 불러오는 중...</p>;
  if (roomQuery.isError) {
    return (
      <EmptyState
        title="협의실에 접근할 수 없습니다"
        text="협의 참여 기업 계정과 요청 상태를 확인해 주세요."
        action={<Button onClick={() => navigate('/negotiations')}>협의 목록으로</Button>}
      />
    );
  }

  const room = roomQuery.data;

  const { counterpartyCompanyName, status } = room;
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;
  const consent = consentQuery.data;

  function openConsent() {
    if (tradingRestricted) return;

    setConsentError('');
    setConfirmingConsent(true);
  }

  // 상대의 최신 제안에 채팅에서 바로 답할 수 있게 한다.
  function theirProposalAction() {
    if (status !== 'ACTIVE' || !theirLatest || !consent) return undefined;
    if (consent.termsMatch) {
      return consent.myConsent ? undefined : { label: '동의하기', onClick: openConsent };
    }
    return {
      label: '같은 조건으로 제안',
      onClick: () => {
        setProposalError('');
        setConfirmTerms({
          quantity: theirLatest.quantity,
          unitPrice: String(Number(theirLatest.unitPrice)),
        });
      },
    };
  }

  return (
    <div className={`u-page ${styles.page}`}>
      <header className={`u-detail-heading ${styles.heading}`}>
        <Link
          className="u-back"
          to={returnTo?.startsWith('/') ? returnTo : '/negotiations'}
          aria-label="이전 화면으로"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div className={styles.title}>
          <h1>
            {counterpartyCompanyName}
            {room.counterpartyVerified && <VerifiedMark />}
          </h1>
          <p>
            <b className={room.sellerIsMe ? 'u-sell' : 'u-buy'}>
              {room.sellerIsMe ? '매도' : '매수'}
            </b>{' '}
            · {productCode(room.vintageYear)} · {room.listingTitle}
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate(`/market/${room.listingId}`)}>
          매물 보기
        </Button>
        <Button variant="ghost" className={styles.report} onClick={() => setReportModalOpen(true)}>
          신고
        </Button>
      </header>

      {activeRestriction && (
        <section className={`u-box ${styles.restrictionNotice}`} aria-label="이용 제한 안내" role="status">
          <strong>채팅 및 거래 기능 이용 제한</strong>
          <p>
            위반 유형 {violationText[activeRestriction.violationType] ?? activeRestriction.violationType}
            {' · '}부과 점수 {activeRestriction.points}점
          </p>
          <p>
            제한 종료{' '}
            {new Date(activeRestriction.endsAt).toLocaleString('ko-KR', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>
        </section>
      )}

      {!!restrictions.data?.length && (
        <details className={`u-box ${styles.restrictionNotice}`}>
          <summary>제재 내역</summary>
          <ul className={styles.restrictionHistory}>
            {restrictions.data.map((restriction) => {
              const { appeal } = restriction;
              const restrictionStatus = restriction.active
                ? '제한 중'
                : restriction.revokedAt ? '제한 해제' : '제한 종료';

              return (
                <li key={restriction.id}>
                  <div>
                    <p>
                      {violationText[restriction.violationType] ?? restriction.violationType}
                      {' · '}{restriction.points}점
                      {' · '}{restrictionStatus}
                    </p>
                    {appeal && <p>이의제기 접수 번호 {appeal.id}</p>}
                    {appeal?.status === 'PENDING' && <p>재심 검토 대기</p>}
                    {appeal?.status === 'RESOLVED' && (
                      <>
                        <p>
                          <strong>
                            {appeal.decision ? appealDecisionLabels[appeal.decision] : '재심 처리 완료'}
                          </strong>
                        </p>
                        {appeal.reviewNote && <p className={styles.reviewNote}>{appeal.reviewNote}</p>}
                        {appeal.reviewedAt && (
                          <p>
                            {new Date(appeal.reviewedAt).toLocaleString('ko-KR', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })} 처리
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  {!appeal && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setAppealRestrictionId(restriction.id)}
                    >
                      이의제기
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <div className={styles.room}>
        <ChatPanel
          key={`chat-${roomId}`}
          messages={messagesQuery.data ?? []}
          proposals={proposals}
          consent={consent}
          proposalAction={tradingRestricted ? undefined : theirProposalAction()}
          myCompanyId={room.myCompanyId}
          otherCompany={counterpartyCompanyName}
          closed={status !== 'ACTIVE' && status !== 'AGREED'}
          tradingRestricted={tradingRestricted}
          connected={connected}
          connectionError={connectionError}
          messagesError={messagesQuery.isError}
          onSend={send}
        />
        <TermsPanel
          key={`terms-${roomId}`}
          status={status}
          tradingRestricted={tradingRestricted}
          otherCompany={counterpartyCompanyName}
          mine={myLatest}
          theirs={theirLatest}
          consent={consent}
          quantity={quantity}
          price={price}
          onQuantityChange={setQuantity}
          onPriceChange={setPrice}
          onPropose={submitTerms}
          onConsent={openConsent}
          pending={
            proposalsQuery.isPending || submitProposal.isPending || giveConsent.isPending
          }
          error={
            proposalsQuery.isError || consentQuery.isError
              ? '거래 조건을 불러오지 못했습니다. 화면을 새로고침해 주세요.'
              : confirmTerms
                ? ''
                : proposalError
          }
        />
      </div>

      {appealRestrictionId !== null && (
        <ModerationAppealDialog
          key={appealRestrictionId}
          restrictionId={appealRestrictionId}
          onClose={() => setAppealRestrictionId(null)}
          onSubmitted={(appealId) => {
            setAppealRestrictionId(null);
            setToast(`이의제기가 접수됐습니다. 접수 번호 ${appealId}`);
            void restrictions.refetch();
          }}
        />
      )}

      {reportModalOpen && (
        <ReportModal
          targetCompanyName={counterpartyCompanyName}
          requiresTarget={reportContext.data?.requiresTarget ?? false}
          checkingContext={reportContext.isFetching}
          contextError={reportContext.isError}
          onRetryContext={() => { void reportContext.refetch(); }}
          targetMessages={(messagesQuery.data ?? []).filter(
            (message) => message.senderCompanyId !== room.myCompanyId,
          )}
          pending={reportMutation.isPending}
          onClose={() => setReportModalOpen(false)}
          onSubmit={async (request) => {
            try {
              await reportMutation.mutateAsync(request);
            } catch (error) {
              void reportContext.refetch();
              throw error;
            }
            setReportModalOpen(false);
            setToast('신고가 접수되었습니다. 운영자가 내용을 검토합니다.');
          }}
        />
      )}

      {!tradingRestricted && confirmTerms && (
        <TermsConfirmDialog
          title="이 조건으로 제안할까요?"
          confirmLabel="제안 보내기"
          quantity={confirmTerms.quantity}
          unitPrice={Number(confirmTerms.unitPrice)}
          pending={submitProposal.isPending}
          error={proposalError}
          onCancel={() => {
            setProposalError('');
            setConfirmTerms(null);
          }}
          onConfirm={confirmProposal}
        />
      )}

      {!tradingRestricted && confirmingConsent && myLatest && (
        <TermsConfirmDialog
          title="이 조건에 동의할까요?"
          confirmLabel="동의하기"
          quantity={myLatest.quantity}
          unitPrice={Number(myLatest.unitPrice)}
          pending={giveConsent.isPending}
          error={
            consent?.termsMatch || giveConsent.isPending
              ? consentError
              : '그사이 조건이 바뀌었습니다. 창을 닫고 최신 제안을 확인해 주세요.'
          }
          onCancel={() => setConfirmingConsent(false)}
          onConfirm={consentToTerms}
        />
      )}

      {showAgreementModal &&
        consent?.agreed &&
        consent.agreedQuantity != null &&
        consent.agreedUnitPrice != null && (
          <Dialog title="거래 조건 합의 완료" onClose={() => setShowAgreementModal(false)}>
            <p>양쪽 기업이 같은 조건에 동의했습니다.</p>
            <TermsList
              quantity={consent.agreedQuantity}
              unitPrice={Number(consent.agreedUnitPrice)}
            />
            <p>합의는 이 사이트 안의 기록입니다. 실제 계약과 대금 지급은 따로 진행됩니다.</p>
            <DialogActions>
              <Button onClick={() => setShowAgreementModal(false)}>확인</Button>
            </DialogActions>
          </Dialog>
        )}

      {newProposalNotice && !showAgreementModal && !confirmTerms && !confirmingConsent && (
        <Dialog title="새 제안이 도착했습니다" onClose={() => setNewProposalNotice(false)}>
          <p>상대 기업이 보낸 수량과 단가를 확인해 주세요.</p>
          <DialogActions>
            <Button onClick={() => setNewProposalNotice(false)}>확인</Button>
          </DialogActions>
        </Dialog>
      )}

      {toast && (
        <div role="status" className={styles.toast}>
          {toast}
        </div>
      )}
    </div>
  );
}

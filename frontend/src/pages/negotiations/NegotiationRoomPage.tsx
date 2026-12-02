import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, CircleHelp, Leaf, MoreHorizontal, Send, ShieldCheck, X } from 'lucide-react';
import type { Proposal as CardProposal } from '../../shared/types';
import type { Proposal as SavedProposal } from '../../features/negotiations/proposalApi';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useChatMessages, useChatRoom } from '../../features/chat/chatQueries';
import { useChatSocket } from '../../features/chat/useChatSocket';
import {
  useMarkRoomMessagesRead,
  useMarkNotificationRead,
  useMarkRoomProposalsRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import { NegotiationCompanyCard } from './NegotiationCompanyCard';
import { NegotiationMemo } from './NegotiationMemo';
import { useProposals,useSubmitProposal } from '../../features/negotiations/proposalQueries';
import { useConsentState, useGiveConsent } from '../../features/negotiations/consentQueries';
import { useNegotiationEvents } from '../../features/negotiations/useNegotiationEvents';
import { ProposalConfirmModal } from './component/ProposalConfirmModal';
import { submitReport } from '../../features/reports/reportApi';
import { ReportModal } from './component/ReportModal';
import styles from './NegotiationRoomPage.module.css';

export function NegotiationRoomPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const validId = Number.isSafeInteger(roomId) && roomId > 0;
  const roomQuery = useChatRoom(roomId);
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
  const [reportMenuOpen, setReportMenuOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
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
  const [message, setMessage] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [sendError, setSendError] = useState('');

  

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
      String(myLatest?.unitPrice ?? room.listingUnitPrice)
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

  function toCardProposal(
    proposal: SavedProposal | undefined,
  ): CardProposal | undefined {
    if (!proposal) return undefined;

    return {
      quantity: proposal.quantity,
      price: Number(proposal.unitPrice),
      at: new Date(proposal.createdAt).toLocaleString('ko-KR'),
    };
  }

  function submitTerms() {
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

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!send(message)) {
      setSendError('채팅 연결 상태와 메시지 내용을 확인해 주세요.');
      return;
    }
    setMessage('');
    setSendError('');
  }

  function applyTheirTerms() {
    if (!theirLatest || roomQuery.data?.status !== 'ACTIVE') {
      return;
    }

    setQuantity(String(theirLatest.quantity));
    setPrice(String(theirLatest.unitPrice));

    setToast(
      '상대 조건을 입력창에 적용했습니다. 제안 보내기를 눌러 전송하세요.'
    );
  }

  function confirmProposal() {
    if (!confirmTerms) return;

    submitProposal.mutate(
      {
        quantity: confirmTerms.quantity,
        unitPrice: confirmTerms.unitPrice,
      },
      {
        onSuccess: () => {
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
    if (!myLatest || !theirLatest || !consentQuery.data?.termsMatch) return;
    setConsentError('');
    giveConsent.mutate(
      { ownProposalId: myLatest.id, otherProposalId: theirLatest.id },
      {
        onSuccess: (result) => {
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

  const sellerProposal = toCardProposal(
    room.sellerIsMe ? myLatest : theirLatest,
  );

  const buyerProposal = toCardProposal(
    room.sellerIsMe ? theirLatest : myLatest,
  );

  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <button className={styles.back} onClick={() => navigate('/negotiations')} aria-label="협의 목록으로 돌아가기">
          <ArrowLeft size={17} />
        </button>
        <div className={styles.headingIcon}><Leaf size={19} /></div>
        <div className={styles.headingCopy}>
          <span>NEGOTIATION / #{room.id}</span>
          <h1>1:1 거래 협의</h1>
          <p>{room.counterpartyCompanyName}과의 협의 공간입니다.</p>
        </div>
        <div className={styles.reportMenu}>
          <button
            type="button"
            className={styles.reportMenuButton}
            aria-label="협의실 메뉴"
            aria-expanded={reportMenuOpen}
            onClick={() => setReportMenuOpen((open) => !open)}
          >
            <MoreHorizontal size={19} />
          </button>
          {reportMenuOpen && (
            <button
              type="button"
              className={styles.reportMenuItem}
              onClick={() => {
                setReportMenuOpen(false);
                setReportModalOpen(true);
              }}
            >
              상대 기업 신고
            </button>
          )}
        </div>
        <button
          className={styles.close}
          onClick={() => navigate(returnTo?.startsWith('/') ? returnTo : '/negotiations')}
          aria-label="협의 화면 닫기"
        >
          <X size={19} />
        </button>
      </header>

      <div className={styles.surface}>
        <div className={styles.productBar}>
          <div>
            <strong>배출권 종류: KAU{String(room.vintageYear).slice(-2)}</strong>
            <i />
            <span>{room.vintageYear}년 배출권 (K-ETS) · {room.listingTitle}</span>
          </div>
          <button onClick={() => navigate(`/market/${room.listingId}`)}>
            <CircleHelp size={14} /> 거래 게시물 보기 <ArrowRight size={12} />
          </button>
        </div>

        <div className={styles.roomGrid}>
          <NegotiationCompanyCard
            role="매도기업"
            company={room.sellerCompanyName}
            editable={room.sellerIsMe}
            quantity={quantity}
            proposal={sellerProposal}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={room.status !== 'ACTIVE'}
          />
          <div className={styles.actions}>
            <div className={styles.exchangeIcon}><ArrowLeftRight size={25} /></div>
            <span className={styles.status}>
                {room.status === 'ACTIVE'
                  ? '협의 중'
                  : room.status === 'AGREED'
                    ? '조건 합의 완료'
                    : room.status === 'CLOSED'
                      ? '협의 종료'
                      : room.status === 'PENDING'
                        ? '수락 대기'
                        : '거절됨'}
              </span>
            <button
              className={styles.offerButton}
              type="button"
              disabled={submitProposal.isPending || room.status !== 'ACTIVE'}
              onClick={submitTerms}
            >
              <Send size={14} />
              {submitProposal.isPending ? '제안 중...' : '제안 보내기'}
            </button>
            <button
              type="button"
              className={styles.agreeButton}
              onClick={applyTheirTerms}
              disabled={!theirLatest || room.status !== 'ACTIVE'}>
                상대 조건 가져오기
              </button>
            <button
              className={styles.agreeButton}
              type="button"
              disabled={
                room.status !== 'ACTIVE' ||
                !myLatest ||
                !theirLatest ||
                !consentQuery.data?.termsMatch ||
                consentQuery.data.myConsent ||
                giveConsent.isPending
              }
              onClick={consentToTerms}
            >
              <Check size={15} />
              {room.status === 'AGREED'
                ? '거래 합의'
                : giveConsent.isPending
                ? '동의 처리 중...'
                : consentQuery.data?.myConsent
                  ? '상대 동의 대기'
                  : '상대 조건 동의'}
            </button>
            <small>
              {room.status === 'AGREED'
                ? '양측의 조건 합의가 기록되었습니다.'
                : room.status === 'CLOSED'
                  ? '다른 협의에서 합의되어 종료되었습니다.'
                  : consentQuery.data?.termsMatch
                    ? '양측이 동의하면 조건 합의가 기록됩니다.'
                    : '양측의 최신 수량과 단가가 같아야 동의할 수 있습니다.'}
            </small>
            {!confirmTerms && proposalError && (
              <p className={styles.error} role="alert">{proposalError}</p>
            )}
            {consentError && <p className={styles.error} role="alert">{consentError}</p>}
          </div>
          <NegotiationCompanyCard
            role="매수기업"
            company={room.buyerCompanyName}
            editable={!room.sellerIsMe}
            proposal={buyerProposal}
            quantity={quantity}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={room.status !== 'ACTIVE'}
          />
          <NegotiationMemo
            messages={messagesQuery.data ?? []}
            myCompanyId={room.myCompanyId}
            otherCompany={room.counterpartyCompanyName}
            message={message}
            setMessage={setMessage}
            connected={connected}
            connectionError={connectionError}
            messagesError={messagesQuery.isError}
            sendError={sendError}
            onSubmit={submitMessage}
            agreement={room.status === 'AGREED' ? consentQuery.data : undefined}
            consentNotice={room.status === 'ACTIVE' && !!consentQuery.data?.theirConsent}
          />
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.disclaimer}>
          <ShieldCheck size={18} />
          <span>채팅과 제안 이력은 저장됩니다. 조건 합의는 양측이 최신 조건에 동의하면 기록됩니다.</span>
        </div>
      </footer>
      {reportModalOpen && (
        <ReportModal
          targetCompanyName={room.counterpartyCompanyName}
          pending={reportMutation.isPending}
          onClose={() => setReportModalOpen(false)}
          onSubmit={async (request) => {
            await reportMutation.mutateAsync(request);
            setReportModalOpen(false);
            setToast('신고가 접수되었습니다. 운영자가 내용을 검토합니다.');
          }}
        />
      )}
      {toast && (
  <div role="status" className={styles.toast}>
    {toast}
  </div>
)}

    {confirmTerms && (
      <ProposalConfirmModal
        quantity={confirmTerms.quantity}
        unitPrice={confirmTerms.unitPrice}
        pending={submitProposal.isPending}
        error={proposalError}
        onCancel={() => {
          setProposalError('');
          setConfirmTerms(null);
        }}
        onConfirm={confirmProposal}
      />
    )}

    {showAgreementModal && consentQuery.data?.agreed && consentQuery.data.agreedQuantity != null && consentQuery.data.agreedUnitPrice != null && (
      <div className={styles.noticeBackdrop}>
        <div className={styles.agreementDialog} role="alertdialog" aria-modal="true" aria-labelledby="agreement-title">
          <Check className={styles.agreementIcon} size={30} />
          <h2 id="agreement-title">거래 조건 합의 완료</h2>
          <p>양측 기업이 동일한 거래 조건에 동의했습니다.</p>
          <div className={styles.agreementTerms}>
            <span>합의 수량 <strong>{consentQuery.data.agreedQuantity.toLocaleString()} t</strong></span>
            <span>합의 단가 <strong>{Number(consentQuery.data.agreedUnitPrice).toLocaleString('ko-KR')}원/t</strong></span>
            <span>총 합의 금액 <strong>{(consentQuery.data.agreedQuantity * Number(consentQuery.data.agreedUnitPrice)).toLocaleString('ko-KR')}원</strong></span>
          </div>
          <small>본 합의는 플랫폼 내 거래 조건 기록입니다. 실제 계약·배출권 이전·대금 지급은 별개입니다.</small>
          <button onClick={() => setShowAgreementModal(false)}>합의 내역 확인</button>
        </div>
      </div>
    )}

    {newProposalNotice && !showAgreementModal && (
      <div className={styles.noticeBackdrop}>
        <div className={styles.noticeDialog} role="alertdialog" aria-modal="true">
          <h2>새 제안이 도착했습니다</h2>
          <p>상대 기업의 최신 수량과 단가를 확인해 주세요.</p>
          <button onClick={() => setNewProposalNotice(false)}>
            확인
          </button>
        </div>
      </div>
    )}
    </div>
  );
}

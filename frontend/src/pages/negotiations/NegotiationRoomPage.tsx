import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, CircleHelp, Leaf, Send, ShieldCheck, X } from 'lucide-react';
import type { Proposal as CardProposal } from '../../shared/types';
import type { Proposal as SavedProposal } from '../../features/negotiations/proposalApi';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { useChatMessages, useChatRoom } from '../../features/chat/chatQueries';
import { useChatSocket } from '../../features/chat/useChatSocket';
import {
  useMarkRoomMessagesRead,
  useUnreadNotifications,
} from '../../features/notifications/notificationQueries';
import { NegotiationCompanyCard } from './NegotiationCompanyCard';
import { NegotiationMemo } from './NegotiationMemo';
import { useProposals,useSubmitProposal } from '../../features/negotiations/proposalQueries';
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
  const proposalsQuery = useProposals(roomId, !!roomQuery.data);
  const submitProposal = useSubmitProposal(roomId);

  const proposals = proposalsQuery.data ?? [];

  const myLatest = [...proposals]
      .reverse()
      .find((item) => item.proposerCompanyId === roomQuery.data?.myCompanyId);

  const theirLatest = [...proposals]
      .reverse()
      .find((item) => item.proposerCompanyId !== roomQuery.data?.myCompanyId);

  const lastRequestedBatch = useRef('');
  const initializedRoomIdRef = useRef<number | null>(null);
  const { connected, connectionError, send } = useChatSocket(
    roomId,
    roomQuery.data?.status === 'ACTIVE',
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
      setSendError('수량은 양의 정수, 단가는 양의 금액으로 입력해 주세요.');
      return;
    }

    submitProposal.mutate(
      { quantity: parsedQuantity, unitPrice: price },
      {
        onSuccess: (result) => {
          setSendError('');
          if (result.agreed) {
            // 합의 결과는 서버 응답으로 확인한다.
            // Query 무효화 후 방 상태·매물 상태가 다시 조회된다.
          }
        },
        onError: () => {
          setSendError('제안을 저장하지 못했습니다. 협의 상태를 확인해 주세요.');
        },
      },
    );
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
                      : '상태 확인'}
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
            <button className={styles.agreeButton} disabled title="조건 합의 기능은 다음 단계에서 연결됩니다.">
              <Check size={15} /> 상대 조건 동의
            </button>
            <small>조건 제안 기능은 준비 중입니다.</small>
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
          />
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.disclaimer}>
          <ShieldCheck size={18} />
          <span>채팅 내용은 저장됩니다. 수량·단가 입력값은 제안 기능이 연결되기 전까지 저장되지 않습니다.</span>
        </div>
      </footer>
    </div>
  );
}

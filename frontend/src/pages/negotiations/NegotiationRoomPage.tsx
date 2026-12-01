import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, CircleHelp, Leaf, Send, ShieldCheck, X } from 'lucide-react';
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
  const lastRequestedBatch = useRef('');
  const { connected, connectionError, send } = useChatSocket(roomId, !!roomQuery.data);
  const [message, setMessage] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [sendError, setSendError] = useState('');

  useEffect(() => {
    if (!roomQuery.data) return;
    setQuantity(String(roomQuery.data.listingQuantity));
    setPrice(String(roomQuery.data.listingUnitPrice));
  }, [roomQuery.data]);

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
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={false}
          />
          <div className={styles.actions}>
            <div className={styles.exchangeIcon}><ArrowLeftRight size={25} /></div>
            <span className={styles.status}>협의 중</span>
            <button className={styles.offerButton} disabled title="제안 저장 기능은 다음 단계에서 연결됩니다.">
              <Send size={14} /> 제안 보내기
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
            quantity={quantity}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={false}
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

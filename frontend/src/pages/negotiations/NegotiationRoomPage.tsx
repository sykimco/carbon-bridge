import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CircleHelp,
  Handshake,
  Leaf,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { usePrototype } from '../../app/PrototypeContext';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { DEMO_COMPANY, getNegotiationParticipants } from '../../shared/negotiationParticipants';
import { NegotiationCompanyCard } from './NegotiationCompanyCard';
import { NegotiationMemo } from './NegotiationMemo';
import styles from './NegotiationRoomPage.module.css';

const timeNow = () =>
  new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

export function NegotiationRoomPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: roomId } = useParams<{ id: string }>();
  const id = Number(roomId);
  const { negotiations, listings, previewCompany, updateNegotiation, sendMessage, sendProposal } =
    usePrototype();
  const room = negotiations.find((item) => item.id === id);
  const listing = listings.find((item) => item.id === room?.listingId);
  const [message, setMessage] = useState('');
  const currentProposal = previewCompany === DEMO_COMPANY ? room?.myProposal : room?.theirProposal;
  const otherProposal = previewCompany === DEMO_COMPANY ? room?.theirProposal : room?.myProposal;
  const [quantity, setQuantity] = useState(
    currentProposal?.quantity.toString() || listing?.quantity.toString() || '',
  );
  const [price, setPrice] = useState(
    currentProposal?.price.toString() || listing?.price.toString() || '',
  );
  const [error, setError] = useState('');
  useEffect(() => {
    setQuantity(currentProposal?.quantity.toString() || listing?.quantity.toString() || '');
    setPrice(currentProposal?.price.toString() || listing?.price.toString() || '');
  }, [id, previewCompany]);
  if (!room || !listing)
    return (
      <EmptyState
        title="협의실을 찾을 수 없습니다"
        text="존재하지 않는 협의입니다."
        action={<Button onClick={() => navigate('/negotiations')}>목록으로</Button>}
      />
    );

  const { requester, recipient } = getNegotiationParticipants(room, listing);
  if (previewCompany !== requester && previewCompany !== recipient)
    return (
      <EmptyState
        title="접근할 수 없는 협의입니다"
        text="이 협의에 참여한 기업 화면에서 확인해 주세요."
        action={<Button onClick={() => navigate('/negotiations')}>협의 목록으로</Button>}
      />
    );
  if (room.status === '요청 대기' || room.status === '거절됨')
    return (
      <EmptyState
        title={room.status === '요청 대기' ? '협의 요청 대기 중' : '거절된 협의 요청'}
        text={
          room.status === '요청 대기'
            ? '상대 기업이 요청을 수락하면 협의실이 열립니다.'
            : '거절된 요청은 협의 목록에서 확인할 수 있습니다.'
        }
        action={<Button onClick={() => navigate('/negotiations')}>협의 목록으로</Button>}
      />
    );

  const isActive = room.status === '협의 중';
  const counterpartCompany = listing.owned ? room.company : DEMO_COMPANY;
  const seller = listing.side === '매도' ? listing.company : counterpartCompany;
  const buyer = listing.side === '매수' ? listing.company : counterpartCompany;
  const sellerIsMe = previewCompany === seller;
  const otherCompany = previewCompany === requester ? recipient : requester;
  const submitMessage = (event: FormEvent) => {
    event.preventDefault();
    if (message.trim() && isActive) {
      sendMessage(id, message.trim());
      setMessage('');
    }
  };
  const submitProposal = (event?: FormEvent) => {
    event?.preventDefault();
    if (!isActive) return;
    if (
      !Number.isInteger(Number(quantity)) ||
      !Number.isInteger(Number(price)) ||
      Number(quantity) <= 0 ||
      Number(price) <= 0
    ) {
      setError('올바른 수량과 단가를 입력하세요.');
      return;
    }
    setError('');
    sendProposal(id, { quantity: Number(quantity), price: Number(price), at: timeNow() });
  };
  const agree = () => {
    if (!isActive || !otherProposal) return;
    setQuantity(String(otherProposal.quantity));
    setPrice(String(otherProposal.price));
    setError('');
    sendProposal(id, { ...otherProposal, at: timeNow() });
  };
  const terminate = () => {
    if (window.confirm('이 협의를 종료할까요?')) updateNegotiation(id, { status: '종료' });
  };

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <button
          className={styles.back}
          onClick={() => navigate('/negotiations')}
          aria-label="협의 목록으로 돌아가기"
        >
          <ArrowLeft size={17} />
        </button>
        <div className={styles.headingIcon}>
          <Leaf size={19} />
        </div>
        <div className={styles.headingCopy}>
          <span>NEGOTIATION / #{room.id}</span>
          <h1>1:1 거래 협의</h1>
          <p>기업 간 배출권 거래를 위한 협의 공간입니다.</p>
        </div>
        <button
          className={styles.close}
          onClick={() => {
            const returnTo = (location.state as { returnTo?: string } | null)?.returnTo;
            navigate(returnTo?.startsWith('/') ? returnTo : '/negotiations');
          }}
          aria-label="협의 화면 닫기"
        >
          <X size={19} />
        </button>
      </header>
      {import.meta.env.DEV && previewCompany !== DEMO_COMPANY && (
        <div className={styles.previewNotice}>
          {previewCompany} 시연용 화면입니다. 실제 상대 기업 계정으로 로그인한 상태가 아닙니다.
        </div>
      )}
      <div className={styles.surface}>
        <div className={styles.productBar}>
          <div>
            <strong>배출권 종류: KAU{String(listing.vintage).slice(-2)}</strong>
            <i />
            <span>{listing.vintage}년 배출권 (K-ETS)</span>
          </div>
          <button onClick={() => navigate(`/market/${listing.id}`)}>
            <CircleHelp size={14} /> 거래 게시물 보기 <ArrowRight size={12} />
          </button>
        </div>
        {room.status === '합의 완료' && (
          <div className={styles.stateNotice}>
            <Check size={15} />
            <span>양측 조건이 일치했습니다. 실제 계약과 배출권 이전은 별도로 진행해야 합니다.</span>
          </div>
        )}
        {room.status === '종료' && (
          <div className={styles.stateNotice}>
            <span>종료된 협의입니다.</span>
          </div>
        )}
        <div className={styles.roomGrid}>
          <NegotiationCompanyCard
            role="매도기업"
            company={seller}
            proposal={sellerIsMe ? currentProposal : otherProposal}
            editable={sellerIsMe}
            quantity={quantity}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={!isActive}
          />
          <div className={styles.actions}>
            <div className={styles.exchangeIcon}>
              <ArrowLeftRight size={25} />
            </div>
            <span className={styles.status}>{room.status}</span>
            <button
              className={styles.offerButton}
              onClick={() => submitProposal()}
              disabled={!isActive}
            >
              <Send size={14} /> 제안 보내기
            </button>
            <button
              className={styles.agreeButton}
              onClick={agree}
              disabled={!isActive || !otherProposal}
            >
              <Check size={15} /> 상대 조건 동의
            </button>
            <small>양측의 수량과 단가가 같으면 합의됩니다.</small>
          </div>
          <NegotiationCompanyCard
            role="매수기업"
            company={buyer}
            proposal={sellerIsMe ? otherProposal : currentProposal}
            editable={!sellerIsMe}
            quantity={quantity}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={!isActive}
          />
          <NegotiationMemo
            room={room}
            currentCompany={previewCompany}
            otherCompany={otherCompany}
            message={message}
            setMessage={setMessage}
            isActive={isActive}
            onSubmit={submitMessage}
          />
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
      <footer className={styles.footer}>
        <div className={styles.disclaimer}>
          <ShieldCheck size={18} />
          <span>
            양측의 수량과 단가가 일치하면 조건 합의로 표시됩니다.
            <br />
            실제 계약과 배출권 이전은 별도로 진행해야 합니다.
          </span>
        </div>
        <div className={styles.footerActions}>
          {room.status === '협의 중' ? (
            <>
              <button className={styles.terminate} onClick={terminate}>
                협의 종료
              </button>
              <button className={styles.finalButton} onClick={agree} disabled={!otherProposal}>
                <Handshake size={16} /> 상대 조건으로 합의하기
              </button>
            </>
          ) : null}
        </div>
      </footer>
    </div>
  );
}

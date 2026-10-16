import { useState, type FormEvent } from 'react';
import {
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
import { useNavigate, useParams } from 'react-router-dom';
import { usePrototype } from '../../app/PrototypeContext';
import { Button, EmptyState } from '../../components/ui/Ui';
import { NegotiationCompanyCard } from './NegotiationCompanyCard';
import { NegotiationMemo } from './NegotiationMemo';
import styles from './NegotiationRoomPage.module.css';

const myCompany = '탄소브릿지 데모기업';
const timeNow = () =>
  new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

export function NegotiationRoomPage() {
  const navigate = useNavigate();
  const { id: roomId } = useParams<{ id: string }>();
  const id = Number(roomId);
  const { negotiations, listings, updateNegotiation, sendMessage, sendProposal } = usePrototype();
  const room = negotiations.find((item) => item.id === id);
  const listing = listings.find((item) => item.id === room?.listingId);
  const [message, setMessage] = useState('');
  const [quantity, setQuantity] = useState(
    room?.myProposal?.quantity.toString() || listing?.quantity.toString() || '',
  );
  const [price, setPrice] = useState(
    room?.myProposal?.price.toString() || listing?.price.toString() || '',
  );
  const [error, setError] = useState('');
  if (!room || !listing)
    return (
      <EmptyState
        title="협의실을 찾을 수 없습니다"
        text="존재하지 않는 협의입니다."
        action={<Button onClick={() => navigate('/negotiations')}>목록으로</Button>}
      />
    );

  const isActive = room.status === '협의 중';
  const myRole = listing.owned ? listing.side : listing.side === '매도' ? '매수' : '매도';
  const seller =
    listing.side === '매도' ? listing.company : listing.owned ? room.company : myCompany;
  const buyer =
    listing.side === '매수' ? listing.company : listing.owned ? room.company : myCompany;
  const sellerIsMe = myRole === '매도';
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
    if (!quantity || !price || Number(quantity) <= 0 || Number(price) < 0) {
      setError('올바른 수량과 단가를 입력하세요.');
      return;
    }
    setError('');
    sendProposal(id, { quantity: Number(quantity), price: Number(price), at: timeNow() });
  };
  const agree = () => {
    if (!isActive || !room.theirProposal) return;
    setQuantity(String(room.theirProposal.quantity));
    setPrice(String(room.theirProposal.price));
    setError('');
    sendProposal(id, { ...room.theirProposal, at: timeNow() });
  };
  const terminate = () => {
    if (window.confirm('이 협의를 종료할까요?')) updateNegotiation(id, { status: '종료' });
  };

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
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
          onClick={() => navigate('/negotiations')}
          aria-label="협의 목록으로 돌아가기"
        >
          <X size={19} />
        </button>
      </header>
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
        {room.status === '요청 대기' && (
          <div className={styles.stateNotice}>
            <ShieldCheck size={15} />
            <span>상대 기업의 협의 수락을 기다리고 있습니다.</span>
            <button onClick={() => updateNegotiation(id, { status: '협의 중' })}>
              데모 협의 진행
            </button>
          </div>
        )}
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
            proposal={sellerIsMe ? room.myProposal : room.theirProposal}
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
              disabled={!isActive || !room.theirProposal}
            >
              <Check size={15} /> 상대 조건 동의
            </button>
            <small>양측의 수량과 단가가 같으면 합의됩니다.</small>
          </div>
          <NegotiationCompanyCard
            role="매수기업"
            company={buyer}
            proposal={sellerIsMe ? room.theirProposal : room.myProposal}
            editable={!sellerIsMe}
            quantity={quantity}
            price={price}
            setQuantity={setQuantity}
            setPrice={setPrice}
            disabled={!isActive}
          />
          <NegotiationMemo
            room={room}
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
          <button onClick={() => navigate('/negotiations')}>취소</button>
          {room.status === '협의 중' ? (
            <>
              <button className={styles.terminate} onClick={terminate}>
                협의 종료
              </button>
              <button className={styles.finalButton} onClick={agree} disabled={!room.theirProposal}>
                <Handshake size={16} /> 상대 조건으로 합의하기
              </button>
            </>
          ) : (
            <button className={styles.finalButton} onClick={() => navigate('/negotiations')}>
              협의 목록 보기
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

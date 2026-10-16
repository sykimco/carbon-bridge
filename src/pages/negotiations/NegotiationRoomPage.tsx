import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, ArrowRight, Check, CircleHelp, Handshake, Leaf, MessageSquareText, Send, ShieldCheck, X } from 'lucide-react';
import { usePrototype } from '../../app/PrototypeContext';
import { Button, EmptyState } from '../../components/ui/Ui';
import { won } from '../../shared/mockData';
import type { Proposal } from '../../shared/types';
import styles from './NegotiationRoomPage.module.css';

const myCompany = '탄소브릿지 데모기업';
const timeNow = () => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

function FactoryIllustration({ buyer = false }: { buyer?: boolean }) {
  return <svg className={styles.illustration} viewBox="0 0 180 92" fill="none" aria-hidden="true">
    <path d="M12 83h156M23 83V56h22v27M49 83V41h25v42M79 83V59l15-9 13 9v24M112 83V34h29v49M146 83V57h18v26" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M28 62h5m6 0h4m-15 9h5m6 0h4M55 49h5m7 0h4m-16 10h5m7 0h4m-16 10h5m7 0h4m47-25h6m7 0h5m-18 11h6m7 0h5m-18 11h6m7 0h5M151 65h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    {buyer ? <path d="M115 34V17h5v17m8 0V11h5v23M100 83V67l-9-5-9 5" stroke="currentColor" strokeWidth="1.8"/> : <path d="M84 59V22h7v32m12-4V15h7v38M85 21h5m14-6h5" stroke="currentColor" strokeWidth="1.8"/>}
    <path d="M16 83V72m0 0c-9-3-9-12 0-16 8 5 8 13 0 16Zm151 11V70m0 0c-8-3-8-11 0-16 8 5 8 12 0 16Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
    <path d="M22 29c4-7 10-8 15-7m101 2c5-6 12-6 17-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".45"/>
  </svg>;
}

function CompanyCard({ role, company, proposal, editable, quantity, price, setQuantity, setPrice, disabled }: {
  role: '매도기업' | '매수기업'; company: string; proposal?: Proposal; editable: boolean;
  quantity: string; price: string; setQuantity: (value: string) => void; setPrice: (value: string) => void; disabled: boolean;
}) {
  return <section className={styles.companyCard} aria-label={role}>
    <div className={styles.companyTop}><span className={styles.role}>{role}</span><span className={styles.partyHint}>{editable ? '나의 조건' : '상대 조건'}</span></div>
    <FactoryIllustration buyer={role === '매수기업'}/>
    <h2>{company}</h2><p className={styles.companyDescription}>{role === '매도기업' ? '배출권을 제안하는 기업' : '배출권 구매를 협의하는 기업'}</p>
    <div className={styles.cardDivider}/>
    <label className={styles.numberField}><span>배출권 수량 <small>(tCO₂eq)</small></span><input type="number" min="1" value={editable ? quantity : proposal?.quantity ?? ''} onChange={e => setQuantity(e.target.value)} readOnly={!editable} disabled={editable && disabled} placeholder="—"/></label>
    <label className={styles.numberField}><span>희망 단가 <small>(원/t)</small></span><input type="number" min="0" value={editable ? price : proposal?.price ?? ''} onChange={e => setPrice(e.target.value)} readOnly={!editable} disabled={editable && disabled} placeholder="—"/></label>
    <div className={styles.cardTotal}><span>예상 거래금액</span><strong>{(editable ? quantity && price : proposal) ? won((editable ? Number(quantity) * Number(price) : (proposal?.quantity || 0) * (proposal?.price || 0))) : '—'}</strong></div>
    <p className={styles.proposalTime}>최근 제안 {editable ? proposal?.at || '미제출' : proposal?.at || '대기 중'}</p>
  </section>;
}

export function NegotiationRoomPage({ id, navigate }: { id: number; navigate: (path: string) => void }) {
  const { negotiations, listings, updateNegotiation, sendMessage, sendProposal } = usePrototype();
  const room = negotiations.find(item => item.id === id);
  const listing = listings.find(item => item.id === room?.listingId);
  const [message, setMessage] = useState('');
  const [quantity, setQuantity] = useState(room?.myProposal?.quantity.toString() || listing?.quantity.toString() || '');
  const [price, setPrice] = useState(room?.myProposal?.price.toString() || listing?.price.toString() || '');
  const [error, setError] = useState('');
  if (!room || !listing) return <EmptyState title="협의실을 찾을 수 없습니다" text="존재하지 않는 협의입니다." action={<Button onClick={() => navigate('/negotiations')}>목록으로</Button>}/>;

  const isActive = room.status === '협의 중';
  const myRole = listing.owned ? listing.side : listing.side === '매도' ? '매수' : '매도';
  const seller = listing.side === '매도' ? listing.company : listing.owned ? room.company : myCompany;
  const buyer = listing.side === '매수' ? listing.company : listing.owned ? room.company : myCompany;
  const sellerIsMe = myRole === '매도';
  const submitMessage = (event: FormEvent) => { event.preventDefault(); if (message.trim() && isActive) { sendMessage(id, message.trim()); setMessage(''); } };
  const submitProposal = (event?: FormEvent) => {
    event?.preventDefault();
    if (!isActive) return;
    if (!quantity || !price || Number(quantity) <= 0 || Number(price) < 0) { setError('올바른 수량과 단가를 입력하세요.'); return; }
    setError('');
    sendProposal(id, { quantity: Number(quantity), price: Number(price), at: timeNow() });
  };
  const agree = () => {
    if (!isActive || !room.theirProposal) return;
    setQuantity(String(room.theirProposal.quantity)); setPrice(String(room.theirProposal.price)); setError('');
    sendProposal(id, { ...room.theirProposal, at: timeNow() });
  };
  const terminate = () => { if (window.confirm('이 협의를 종료할까요?')) updateNegotiation(id, { status: '종료' }); };

  return <div className={styles.page}>
    <header className={styles.heading}><div className={styles.headingIcon}><Leaf size={19}/></div><div className={styles.headingCopy}><span>NEGOTIATION / #{room.id}</span><h1>1:1 거래 협의</h1><p>기업 간 배출권 거래를 위한 협의 공간입니다.</p></div><button className={styles.close} onClick={() => navigate('/negotiations')} aria-label="협의 목록으로 돌아가기"><X size={19}/></button></header>
    <div className={styles.surface}>
      <div className={styles.productBar}><div><strong>배출권 종류: KAU{String(listing.vintage).slice(-2)}</strong><i/><span>{listing.vintage}년 배출권 (K-ETS)</span></div><button onClick={() => navigate(`/market/${listing.id}`)}><CircleHelp size={14}/> 거래 게시물 보기 <ArrowRight size={12}/></button></div>
      {room.status === '요청 대기' && <div className={styles.stateNotice}><ShieldCheck size={15}/><span>상대 기업의 협의 수락을 기다리고 있습니다.</span><button onClick={() => updateNegotiation(id, { status: '협의 중' })}>데모 협의 진행</button></div>}
      {room.status === '합의 완료' && <div className={styles.stateNotice}><Check size={15}/><span>양측 조건이 일치했습니다. 실제 계약과 배출권 이전은 별도로 진행해야 합니다.</span></div>}
      {room.status === '종료' && <div className={styles.stateNotice}><span>종료된 협의입니다.</span></div>}
      <div className={styles.roomGrid}>
        <CompanyCard role="매도기업" company={seller} proposal={sellerIsMe ? room.myProposal : room.theirProposal} editable={sellerIsMe} quantity={quantity} price={price} setQuantity={setQuantity} setPrice={setPrice} disabled={!isActive}/>
        <div className={styles.actions}><div className={styles.exchangeIcon}><ArrowLeftRight size={25}/></div><span className={styles.status}>{room.status}</span><button className={styles.offerButton} onClick={() => submitProposal()} disabled={!isActive}><Send size={14}/> 제안 보내기</button><button className={styles.agreeButton} onClick={agree} disabled={!isActive || !room.theirProposal}><Check size={15}/> 상대 조건 동의</button><small>양측의 수량과 단가가 같으면 합의됩니다.</small></div>
        <CompanyCard role="매수기업" company={buyer} proposal={sellerIsMe ? room.theirProposal : room.myProposal} editable={!sellerIsMe} quantity={quantity} price={price} setQuantity={setQuantity} setPrice={setPrice} disabled={!isActive}/>
        <section className={styles.memo}><div className={styles.memoHeader}><MessageSquareText size={17}/><div><h2>협의 메모</h2><span>{room.company}와의 대화</span></div></div><div className={styles.messages}>{room.messages.map(item => item.author === 'system' ? <div className={styles.systemMessage} key={item.id}>{item.text}<small>{item.time}</small></div> : <div className={`${styles.message} ${item.author === 'me' ? styles.myMessage : ''}`} key={item.id}><div className={styles.messageAuthor}><span>{item.author === 'me' ? '나' : room.company.slice(0, 1)}</span><strong>{item.author === 'me' ? myCompany : room.company}</strong><small>{item.time}</small></div><p>{item.text}</p></div>)}</div><form className={styles.chatForm} onSubmit={submitMessage}><div><input value={message} maxLength={500} onChange={e => setMessage(e.target.value)} placeholder="메시지를 입력하세요..." disabled={!isActive} aria-label="협의 메시지"/><button type="submit" disabled={!isActive || !message.trim()} aria-label="메시지 전송"><Send size={15}/></button></div><span>{message.length} / 500</span></form></section>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
    <footer className={styles.footer}><div className={styles.disclaimer}><ShieldCheck size={18}/><span>양측의 수량과 단가가 일치하면 조건 합의로 표시됩니다.<br/>실제 계약과 배출권 이전은 별도로 진행해야 합니다.</span></div><div className={styles.footerActions}><button className={styles.cancel} onClick={() => navigate('/negotiations')}>취소</button>{room.status === '협의 중' ? <><button className={styles.terminate} onClick={terminate}>협의 종료</button><button className={styles.finalButton} onClick={agree} disabled={!room.theirProposal}><Handshake size={16}/> 상대 조건으로 합의하기</button></> : <button className={styles.finalButton} onClick={() => navigate('/negotiations')}>협의 목록 보기</button>}</div></footer>
  </div>;
}

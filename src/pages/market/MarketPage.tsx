import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Filter, Plus, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { usePrototype } from '../../app/PrototypeContext';
import { Badge, Button, Card, CardHeader, EmptyState, Field, PageHeading } from '../../components/ui/Ui';
import { amount, won } from '../../shared/mockData';
import type { ListingSide } from '../../shared/types';
import styles from './MarketPage.module.css';

export function MarketPage({ navigate }: { navigate: (path: string) => void }) {
  const { listings } = usePrototype();
  const [side, setSide] = useState<'전체' | ListingSide>('전체');
  const [year, setYear] = useState('전체 연도');
  const [sort, setSort] = useState('최신순');
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [minQuantity, setMinQuantity] = useState('');
  useEffect(() => {
    const onSearch = (event: Event) => setQuery((event as CustomEvent<string>).detail);
    window.addEventListener('carbonbridge-search', onSearch);
    return () => window.removeEventListener('carbonbridge-search', onSearch);
  }, []);
  const filtered = useMemo(() => {
    const items = listings.filter(item => item.status === '모집 중' && (side === '전체' || item.side === side) && (year === '전체 연도' || item.vintage.toString() === year) && (!minQuantity || item.quantity >= Number(minQuantity)) && `${item.title} ${item.company} ${item.vintage}`.toLowerCase().includes(query.toLowerCase()));
    return items.sort((a, b) => sort === '낮은 가격순' ? a.price - b.price : sort === '많은 수량순' ? b.quantity - a.quantity : b.id - a.id);
  }, [listings, side, year, sort, query, minQuantity]);
  return <><PageHeading eyebrow="MARKET / KAU" title="거래 마켓" description="인증된 기업의 탄소배출권 매도·매수 매물을 탐색하세요." action={<Button onClick={() => navigate('/my/listings/new')}><Plus size={13} /> 거래 등록</Button>} />
    <div className={styles.marketSummary}><div><span>모집 중인 매물</span><strong>{listings.filter(item => item.status === '모집 중').length.toString().padStart(2, '0')}</strong><small>건</small></div><div><span>매도 매물</span><strong>{listings.filter(item => item.status === '모집 중' && item.side === '매도').length.toString().padStart(2, '0')}</strong><small>건</small></div><div><span>매수 매물</span><strong>{listings.filter(item => item.status === '모집 중' && item.side === '매수').length.toString().padStart(2, '0')}</strong><small>건</small></div><p>거래 상품: KAU 할당배출권<br/>가격과 수량은 게시 기업의 희망 조건입니다.</p></div>
    <Card><div className={styles.filterBar}><div className={styles.tabGroup}>{(['전체', '매도', '매수'] as const).map(value => <button key={value} className={side === value ? styles.selected : ''} onClick={() => setSide(value)}>{value}</button>)}</div><div className={styles.filters}><div className={styles.searchBox}><Search size={13}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="기업명, 게시물 검색" aria-label="매물 검색" /></div><select value={year} onChange={e => setYear(e.target.value)} aria-label="대상 연도"><option>전체 연도</option><option>2026</option><option>2025</option><option>2024</option></select><select value={minQuantity} onChange={e => setMinQuantity(e.target.value)} aria-label="최소 수량"><option value="">전체 수량</option><option value="5000">5,000t 이상</option><option value="10000">10,000t 이상</option></select><select value={sort} onChange={e => setSort(e.target.value)} aria-label="정렬"><option>최신순</option><option>낮은 가격순</option><option>많은 수량순</option></select></div></div><div className={styles.resultInfo}><span><SlidersHorizontal size={12}/> 검색 결과 <strong>{filtered.length}</strong>건</span><span><Filter size={12}/> KAU · 금전 매매</span></div>
      {filtered.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>구분</th><th>거래 게시물</th><th>등록 기업</th><th>수량</th><th>희망 단가</th><th>희망 총액</th><th>등록일</th><th></th></tr></thead><tbody>{filtered.map(item => <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}><td><Badge tone={item.side === '매도' ? 'red' : 'green'}>{item.side}</Badge></td><td><strong>{item.title}</strong><small>KAU · {item.vintage}</small></td><td><span className={styles.companyName}>{item.company}</span>{item.verified && <ShieldCheck size={12} color="#609a70"/>}</td><td>{amount(item.quantity)} t</td><td><strong>{won(item.price)}</strong></td><td>{won(item.quantity * item.price)}</td><td>{item.date}</td><td><ArrowRight size={14} color="#9ca39d" /></td></tr>)}</tbody></table></div> : <EmptyState title="검색 결과가 없습니다" text="검색어나 필터 조건을 조정해 보세요." />}
    </Card><p className={styles.footnote}>기업 신원 인증은 배출권 보유 수량의 실시간 인증을 뜻하지 않습니다. 실제 거래 조건은 협의실에서 확인하세요.</p></>;
}

export function ListingDetailPage({ id, navigate }: { id: number; navigate: (path: string) => void }) {
  const { listings, requestNegotiation, updateListing, deleteListing } = usePrototype();
  const listing = listings.find(item => item.id === id);
  if (!listing) return <EmptyState title="게시물을 찾을 수 없습니다" text="삭제되었거나 존재하지 않는 매물입니다." action={<Button onClick={() => navigate('/market')}>마켓으로 돌아가기</Button>} />;
  const request = () => { const roomId = requestNegotiation(listing); navigate(`/negotiations/${roomId}`); };
  const close = () => { if (window.confirm('이 게시물의 모집을 종료할까요?')) updateListing(id, { status: '모집 종료' }); };
  const remove = () => { if (window.confirm('이 게시물을 삭제할까요?')) { deleteListing(id); navigate('/my/listings'); } };
  return <><button className={styles.back} onClick={() => navigate(listing.owned ? '/my/listings' : '/market')}><ArrowLeft size={13}/> {listing.owned ? '내 거래 관리' : '거래 마켓'}으로 돌아가기</button><PageHeading eyebrow={`LISTING / #${listing.id}`} title={listing.title} description={`등록일 ${listing.date} · 조회 가능한 거래 게시물`} action={<Badge tone={listing.status === '모집 중' ? 'green' : 'neutral'}>{listing.status}</Badge>} />
    <div className={styles.detailGrid}><div className={styles.detailMain}><Card><CardHeader title="거래 조건" action={<Badge tone={listing.side === '매도' ? 'red' : 'green'}>{listing.side}</Badge>} /><div className={styles.conditionGrid}><div><span>거래 상품</span><strong>KAU 할당배출권</strong></div><div><span>대상 연도</span><strong>{listing.vintage}년</strong></div><div><span>거래 수량</span><strong>{amount(listing.quantity)} <small>tCO₂eq</small></strong></div><div><span>희망 단가</span><strong>{won(listing.price)} <small>/ t</small></strong></div></div><div className={styles.totalBar}><span>희망 거래 총액</span><strong>{won(listing.quantity * listing.price)}</strong></div></Card><Card><CardHeader title="거래 설명" /><p className={styles.description}>{listing.description}</p></Card></div><div className={styles.detailAside}><Card><CardHeader title="등록 기업" /><div className={styles.companyPanel}><div className={styles.companyLogo}>{listing.company.slice(0, 1)}</div><strong>{listing.company}</strong><span><ShieldCheck size={13}/> 기업 신원 인증 완료</span><p>기업 신원 인증과 배출권 보유 증빙은 별도의 검토 항목입니다.</p></div></Card><Card><div className={styles.actionPanel}><strong>{listing.owned ? '내가 등록한 게시물' : '이 기업과 거래를 협의해 보세요'}</strong><p>{listing.owned ? '게시물과 협의 현황을 관리할 수 있습니다.' : '협의 요청 후 1:1 협의실에서 거래 조건을 제안할 수 있습니다.'}</p>{listing.owned ? <><Button onClick={() => navigate(`/my/listings/${id}/edit`)}>게시물 수정 <ArrowRight size={12}/></Button><Button variant="secondary" onClick={() => navigate('/negotiations')}>관련 협의 보기</Button>{listing.status === '모집 중' && <Button variant="secondary" onClick={close}>모집 종료</Button>}<Button variant="danger" onClick={remove}>게시물 삭제</Button></> : <Button disabled={listing.status !== '모집 중'} onClick={request}>거래 협의 요청 <ArrowRight size={12}/></Button>}</div></Card></div></div>
    <p className={styles.footnote}>조건 합의 완료는 실제 계약 체결·배출권 이전·대금 지급을 의미하지 않습니다.</p></>;
}

export function ListingFormPage({ id, navigate }: { id?: number; navigate: (path: string) => void }) {
  const { listings, createListing, updateListing } = usePrototype();
  const current = listings.find(item => item.id === id && item.owned);
  const [side, setSide] = useState<ListingSide>(current?.side || '매도');
  const [title, setTitle] = useState(current?.title || '');
  const [vintage, setVintage] = useState(current?.vintage.toString() || '2025');
  const [quantity, setQuantity] = useState(current?.quantity.toString() || '');
  const [price, setPrice] = useState(current?.price.toString() || '');
  const [description, setDescription] = useState(current?.description || '');
  const [attest, setAttest] = useState(false);
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !description.trim() || Number(quantity) <= 0 || Number(price) < 0 || !price) { setError('제목, 설명, 올바른 수량과 희망 단가를 입력하세요.'); return; }
    if (side === '매도' && !attest && !current) { setError('처분 가능한 물량임을 확인해 주세요.'); return; }
    const value = { side, title: title.trim(), vintage: Number(vintage), quantity: Number(quantity), price: Number(price), description: description.trim() };
    if (current) { updateListing(current.id, value); navigate(`/market/${current.id}`); }
    else { const created = createListing(value); navigate(`/market/${created}`); }
  };
  return <><button className={styles.back} onClick={() => navigate('/my/listings')}><ArrowLeft size={13}/> 내 거래 관리로 돌아가기</button><PageHeading eyebrow="LISTING / CREATE" title={current ? '거래 게시물 수정' : '새 거래 게시물 등록'} description="희망 거래 조건을 입력하고 거래 상대 기업을 찾아보세요." /><div className={styles.formGrid}><form onSubmit={submit}><Card><CardHeader title="거래 기본 정보" subtitle="KAU 할당배출권 금전 매매를 지원합니다." /><div className={styles.formBody}><Field label="거래 구분"><div className={styles.sideSelect}><button type="button" className={side === '매도' ? styles.chosen : ''} onClick={() => setSide('매도')}><ArrowUpRight size={14}/> 매도</button><button type="button" className={side === '매수' ? styles.chosen : ''} onClick={() => setSide('매수')}><ArrowDown size={14}/> 매수</button></div></Field><Field label="게시물 제목 *"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="예: KAU 2025 할당배출권 매도" maxLength={80}/></Field><div className={styles.twoCol}><Field label="배출권 종류"><select disabled value="KAU"><option>KAU</option></select></Field><Field label="대상 연도 *"><select value={vintage} onChange={e => setVintage(e.target.value)}><option>2024</option><option>2025</option><option>2026</option></select></Field></div><div className={styles.twoCol}><Field label="거래 수량 (tCO₂eq) *"><input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="예: 5,000" /></Field><Field label="희망 단가 (원/t) *"><input type="number" min="0" value={price} onChange={e => setPrice(e.target.value)} placeholder="예: 14,200" /></Field></div><Field label="거래 상세 설명 *"><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="거래 조건과 협의 가능 사항을 입력하세요." /></Field>{side === '매도' && <div className={styles.attest}><label><input type="checkbox" checked={attest || Boolean(current)} onChange={e => setAttest(e.target.checked)}/><span>입력한 수량이 처분 가능한 물량임을 확인합니다.</span></label><small>배출권 보유 증빙 제출은 선택 사항이며, 필요 시 상대 기업 또는 운영자가 추가 자료를 요청할 수 있습니다.</small></div>}{error && <p className={styles.error}>{error}</p>}</div><div className={styles.formActions}><Button type="button" variant="secondary" onClick={() => navigate('/my/listings')}>취소</Button><Button type="submit"><Check size={13}/> {current ? '수정 저장' : '거래 등록'}</Button></div></Card></form><div className={styles.formAside}><Card><CardHeader title="예상 거래 총액" /><div className={styles.estimate}><span>{quantity && price ? won(Number(quantity) * Number(price)) : '— 원'}</span><small>입력한 수량 × 희망 단가</small></div></Card><Card><CardHeader title="등록 전 확인" /><div className={styles.checklist}><p><Check size={13}/> 기업 신원 인증 완료</p><p><Check size={13}/> KAU 금전 매매 지원</p><p><Check size={13}/> 게시 후 조건 협의 가능</p></div></Card></div></div></>;
}

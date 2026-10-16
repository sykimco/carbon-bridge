import { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Plus, Search } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Field, PageHeading } from '../../components/ui/Ui';
import { notices } from '../../shared/mockData';
import styles from './SupportPage.module.css';

type Inquiry = { id: number; type: string; title: string; body: string; date: string; status: '답변 대기' | '답변 완료' };
const starter: Inquiry[] = [{ id: 1, type: '거래 협의', title: '거래 조건 수정 관련 문의', body: '제출한 거래 조건을 수정하고 싶습니다.', date: '2026.10.12', status: '답변 완료' }];
const stored = (): Inquiry[] => { try { return JSON.parse(localStorage.getItem('cb-inquiries') || 'null') || starter; } catch { return starter; } };
const guide = [
  { title: '01. 기업 인증', text: '기업 정보를 등록하고 사업자 증빙을 제출하면 운영자가 검토합니다. 승인된 기업은 거래 기능을 이용할 수 있습니다.' },
  { title: '02. 매물 등록', text: 'KAU 배출권의 매도 또는 매수 게시물을 등록합니다. 대상 연도, 수량, 희망 단가를 입력하세요.' },
  { title: '03. 거래 상대 탐색', text: '거래 마켓에서 구분, 연도, 수량 등으로 매물을 검색하고 상세 조건을 확인하세요.' },
  { title: '04. 1:1 협의', text: '상대 기업에 협의를 요청한 뒤 수락되면 채팅과 거래 교환창을 통해 조건을 협의합니다.' },
  { title: '05. 조건 합의', text: '양측 최신 제안의 수량과 단가가 일치하면 조건 합의로 기록됩니다. 실제 거래는 별도 절차에 따라 진행합니다.' },
];
const faqs = [
  { category: '기업 인증', question: '기업 인증과 배출권 보유 증빙은 같은 건가요?', answer: '아닙니다. 기업 신원 인증, 보유 증빙 제출, 보유 증빙 검토 완료는 각각 별도 상태로 관리합니다.' },
  { category: '거래 등록', question: '매도 게시물 등록 시 보유 증빙이 필수인가요?', answer: '아닙니다. 보유 증빙은 선택 제출입니다. 다만 상대 기업의 요청이나 이상 거래 정황이 있으면 추가 자료를 요청할 수 있습니다.' },
  { category: '거래 협의', question: '채팅으로 거래에 동의하면 합의가 완료되나요?', answer: '아닙니다. 거래 교환창에서 양측이 제출한 최신 수량과 단가가 일치해야 조건 합의로 기록됩니다.' },
  { category: '거래 결과', question: '조건 합의 완료가 실제 배출권 이전을 의미하나요?', answer: '아닙니다. 계약 체결, 배출권 이전, 대금 지급은 플랫폼 외부에서 당사자가 별도로 진행해야 합니다.' },
];

export function SupportPage({ section, navigate }: { section: string; navigate: (path: string) => void }) {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [inquiries] = useState(stored);
  const tabs = [{ path: '/support/guide', label: '이용 안내' }, { path: '/support/faq', label: 'FAQ' }, { path: '/support/notices', label: '공지사항' }, { path: '/support/inquiries', label: '내 문의' }];
  const noticeId = Number(section.split('/')[2]);
  const currentNotice = notices.find(item => item.id === noticeId);
  const inquiryId = Number(section.split('/')[2]);
  const currentInquiry = inquiries.find(item => item.id === inquiryId);
  return <><PageHeading eyebrow="SUPPORT" title="고객지원" description="서비스 이용 방법과 공지사항, 문의 내역을 확인하세요." action={section.startsWith('/support/inquiries') ? <Button onClick={() => navigate('/support/inquiries/new')}><Plus size={13}/> 문의 작성</Button> : undefined}/><div className={styles.tabs}>{tabs.map(tab => <button key={tab.path} className={section.startsWith(tab.path) ? styles.active : ''} onClick={() => navigate(tab.path)}>{tab.label}</button>)}</div>
    {section === '/support/guide' && <div className={styles.guideGrid}><Card><CardHeader title="거래 진행 단계" subtitle="기업 가입부터 조건 합의까지" /><div className={styles.steps}>{guide.map(item => <div key={item.title}><strong>{item.title}</strong><p>{item.text}</p></div>)}</div></Card><Card><CardHeader title="서비스 책임 범위" /><div className={styles.scope}><strong>조건 합의는 실제 거래 완료가 아닙니다.</strong><p>Carbon Bridge는 기업 간 거래 상대 탐색과 조건 협의를 지원합니다. 계약 체결, 배출권 이전, 대금 지급, 정부 신고 및 정산은 서비스 범위에 포함되지 않습니다.</p><Button variant="secondary" onClick={() => navigate('/support/faq')}>자주 묻는 질문 <ArrowRight size={12}/></Button></div></Card></div>}
    {section === '/support/faq' && <Card><CardHeader title="자주 묻는 질문" /><div className={styles.search}><Search size={13}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="질문 검색" aria-label="FAQ 검색"/></div>{faqs.filter(item => `${item.question} ${item.answer}`.includes(query)).map((item, index) => <div className={styles.faq} key={item.question}><button onClick={() => setOpenFaq(openFaq === index ? null : index)}><span><small>{item.category}</small><strong>{item.question}</strong></span>{openFaq === index ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}</button>{openFaq === index && <p>{item.answer}</p>}</div>)}</Card>}
    {section.startsWith('/support/notices') && (currentNotice ? <Card><CardHeader title={currentNotice.title} subtitle={`${currentNotice.date} · Carbon Bridge 운영팀`}/><p className={styles.noticeBody}>{currentNotice.body}</p><div className={styles.detailFooter}><Button variant="secondary" onClick={() => navigate('/support/notices')}>목록으로</Button></div></Card> : <Card><CardHeader title="공지사항" />{notices.map(item => <button className={styles.listRow} key={item.id} onClick={() => navigate(`/support/notices/${item.id}`)}><span>{item.important && <Badge tone="amber">중요</Badge>}<strong>{item.title}</strong></span><small>{item.date}</small><ArrowRight size={13}/></button>)}</Card>)}
    {section === '/support/inquiries' && <Card><CardHeader title="내 문의 내역" />{inquiries.length ? inquiries.map(item => <button className={styles.listRow} key={item.id} onClick={() => navigate(`/support/inquiries/${item.id}`)}><span><Badge tone={item.status === '답변 완료' ? 'green' : 'amber'}>{item.status}</Badge><strong>{item.title}</strong></span><small>{item.date}</small><ArrowRight size={13}/></button>) : <EmptyState title="문의 내역이 없습니다" text="궁금한 점을 문의해 주세요."/>}</Card>}
    {currentInquiry && <Card><CardHeader title={currentInquiry.title} subtitle={`${currentInquiry.type} · ${currentInquiry.date}`} action={<Badge tone={currentInquiry.status === '답변 완료' ? 'green' : 'amber'}>{currentInquiry.status}</Badge>}/><p className={styles.noticeBody}>{currentInquiry.body}</p>{currentInquiry.status === '답변 완료' && <div className={styles.answer}><strong>Carbon Bridge 운영팀 답변</strong><p>안녕하세요. 제안 조건은 협의실에서 새 제안을 제출하여 갱신할 수 있습니다. 감사합니다.</p></div>}<div className={styles.detailFooter}><Button variant="secondary" onClick={() => navigate('/support/inquiries')}>목록으로</Button></div></Card>}
  </>;
}

export function InquiryFormPage({ navigate }: { navigate: (path: string) => void }) {
  const [type, setType] = useState('거래 협의');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (!title.trim() || !body.trim()) { setError('제목과 내용을 입력하세요.'); return; } const next: Inquiry[] = [{ id: Date.now(), type, title: title.trim(), body: body.trim(), date: new Date().toLocaleDateString('ko-KR'), status: '답변 대기' }, ...stored()]; localStorage.setItem('cb-inquiries', JSON.stringify(next)); navigate('/support/inquiries'); };
  return <><button className={styles.back} onClick={() => navigate('/support/inquiries')}><ArrowLeft size={13}/> 내 문의로 돌아가기</button><PageHeading eyebrow="SUPPORT / INQUIRY" title="문의 작성" description="서비스 이용 중 궁금한 내용을 보내주세요."/><Card><CardHeader title="문의 내용"/><form className={styles.form} onSubmit={submit}><Field label="문의 유형"><select value={type} onChange={e => setType(e.target.value)}><option>거래 협의</option><option>거래 게시물</option><option>기업 인증</option><option>계정</option><option>기타</option></select></Field><Field label="제목 *"><input value={title} onChange={e => setTitle(e.target.value)} placeholder="문의 제목을 입력하세요"/></Field><Field label="내용 *"><textarea value={body} onChange={e => setBody(e.target.value)} placeholder="문의 내용을 자세히 입력하세요"/></Field>{error && <p className={styles.error}>{error}</p>}<div><Button variant="secondary" type="button" onClick={() => navigate('/support/inquiries')}>취소</Button><Button type="submit">문의 등록</Button></div></form></Card></>;
}

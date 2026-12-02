import { ArrowRight, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useMyInquiries, useMyInquiry } from '../../../features/inquiries/inquiryQueries';
import { useNotice, useNotices } from '../../../features/notices/noticeQueries';
import { faqs, guide } from '../supportContent';

import styles from './SupportSections.module.css';
export function SupportGuide() {
  const navigate = useNavigate();
  return (
    <div className={styles.guideGrid}>
      <Card>
        <CardHeader title="거래 진행 단계" subtitle="기업 가입부터 조건 합의까지" />
        <div className={styles.steps}>
          {guide.map((item) => (
            <div key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="서비스 책임 범위" />
        <div className={styles.scope}>
          <strong>조건 합의는 실제 거래 완료가 아닙니다.</strong>
          <p>
            Carbon Bridge는 기업 간 거래 상대 탐색과 조건 협의를 지원합니다. 계약 체결, 배출권 이전,
            대금 지급, 정부 신고 및 정산은 서비스 범위에 포함되지 않습니다.
          </p>
          <Button variant="secondary" onClick={() => navigate('/support/faq')}>
            자주 묻는 질문 <ArrowRight size={12} />
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface SupportFaqProps {
  query: string;
  setQuery: (query: string) => void;
  openFaq: number | null;
  setOpenFaq: (index: number | null) => void;
}

export function SupportFaq({ query, setQuery, openFaq, setOpenFaq }: SupportFaqProps) {
  return (
    <Card>
      <CardHeader title="자주 묻는 질문" />
      <div className={styles.search}>
        <Search size={13} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="질문 검색"
          aria-label="FAQ 검색"
        />
      </div>
      {faqs
        .filter((item) => `${item.question} ${item.answer}`.includes(query))
        .map((item, index) => (
          <div className={styles.faq} key={item.question}>
            <button onClick={() => setOpenFaq(openFaq === index ? null : index)}>
              <span>
                <small>{item.category}</small>
                <strong>{item.question}</strong>
              </span>
              {openFaq === index ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {openFaq === index && <p>{item.answer}</p>}
          </div>
        ))}
    </Card>
  );
}

export function SupportNotices() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const noticeId = Number(id);
  const listQuery = useNotices();
  const detailQuery = useNotice(noticeId);
  if (id && (!Number.isSafeInteger(noticeId) || noticeId <= 0)) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (id && detailQuery.isPending) return <p>공지를 불러오는 중...</p>;
  if (!id && listQuery.isPending) return <p>공지사항을 불러오는 중...</p>;
  if (!id && listQuery.isError) return <p role="alert">공지사항을 불러오지 못했습니다.</p>;
  if (id && detailQuery.isError) {
    return (
      <Card>
        <EmptyState
          title="공지를 찾을 수 없습니다"
          text="삭제되었거나 존재하지 않는 공지입니다."
          action={<Button onClick={() => navigate('/support/notices')}>목록으로</Button>}
        />
      </Card>
    );
  }

  const notices = listQuery.data ?? [];
  const currentNotice = detailQuery.data;
  return id && currentNotice ? (
    <Card>
      <CardHeader
        title={currentNotice.title}
        subtitle={`${new Date(currentNotice.createdAt).toLocaleDateString('ko-KR')} · Carbon Bridge 운영팀`}
      />
      <p className={styles.noticeBody}>{currentNotice.body}</p>
      <div className={styles.detailFooter}>
        <Button variant="secondary" onClick={() => navigate('/support/notices')}>
          목록으로
        </Button>
      </div>
    </Card>
  ) : (
    <Card>
      <CardHeader title="공지사항" />
      {notices.map((item) => (
        <button
          className={styles.listRow}
          key={item.id}
          onClick={() => navigate(`/support/notices/${item.id}`)}
        >
          <span>
            {item.important && <Badge tone="amber">중요</Badge>}
            <strong>{item.title}</strong>
          </span>
          <small>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</small>
          <ArrowRight size={13} />
        </button>
      ))}
      {!notices.length && (
        <EmptyState title="등록된 공지가 없습니다" text="새 공지가 등록되면 이곳에 표시됩니다." />
      )}
    </Card>
  );
}

interface SupportInquiriesProps {
  section: string;
}

export function SupportInquiries({ section}: SupportInquiriesProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const inquiryId = Number(id);
  const listQuery = useMyInquiries();
  const detailQuery = useMyInquiry(inquiryId);

  if (section !== '/support/inquiries' && (!Number.isSafeInteger(inquiryId) || inquiryId <= 0)) {
    return <p role="alert">올바르지 않은 문의 번호입니다.</p>;
  }

  if (section === '/support/inquiries' && listQuery.isPending) {
    return <p>문의 내역을 불러오는 중...</p>;
  }
  if (section === '/support/inquiries' && listQuery.isError) {
    return <p role="alert">문의 내역을 불러오지 못했습니다.</p>;
  }
  if (section !== '/support/inquiries' && detailQuery.isPending) {
    return <p>문의를 불러오는 중...</p>;
  }
  if (section !== '/support/inquiries' && detailQuery.isError) {
    return <p role="alert">문의 내역에 접근할 수 없습니다.</p>;
  }

  const inquiries = listQuery.data ?? [];
  const currentInquiry = detailQuery.data;
  return (
    <>
      {section === '/support/inquiries' && (
        <Card>
          <CardHeader title="내 문의 내역" />
          {inquiries.length ? (
            inquiries.map((item) => (
              <button
                className={styles.listRow}
                key={item.id}
                onClick={() => navigate(`/support/inquiries/${item.id}`)}
              >
                <span>
                  <Badge tone={item.status === 'ANSWERED' ? 'green' : 'amber'}>
                    {item.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}
                  </Badge>
                  <strong>{item.title}</strong>
                </span>
                <small>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</small>
                <ArrowRight size={13} />
              </button>
            ))
          ) : (
            <EmptyState title="문의 내역이 없습니다" text="궁금한 점을 문의해 주세요." />
          )}
        </Card>
      )}
      {currentInquiry && (
        <Card>
          <CardHeader
            title={currentInquiry.title}
            subtitle={`${currentInquiry.category} · ${new Date(currentInquiry.createdAt).toLocaleDateString('ko-KR')}`}
            action={
              <Badge tone={currentInquiry.status === 'ANSWERED' ? 'green' : 'amber'}>
                {currentInquiry.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}
              </Badge>
            }
          />
          <p className={styles.noticeBody}>{currentInquiry.body}</p>
          {(currentInquiry.replies ?? []).map((reply) => (
            <div className={styles.answer} key={reply.id}>
              <strong>Carbon Bridge 운영팀 답변 · {new Date(reply.createdAt).toLocaleString('ko-KR')}</strong>
              <p>{reply.body}</p>
            </div>
          ))}
          <div className={styles.detailFooter}>
            <Button variant="secondary" onClick={() => navigate('/support/inquiries')}>
              목록으로
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

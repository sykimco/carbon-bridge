import { useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

import { useAdminInquiries, useAnswerInquiry } from '../../../features/inquiries/inquiryQueries';
import type { Inquiry } from '../../../features/inquiries/inquiryApi';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Field } from '../../../components/ui/Field';

import styles from './AdminInquiriesSection.module.css';

interface InquiryItemProps {
  inquiry: Inquiry;
  open: boolean;
  onToggle: () => void;
}

function InquiryItem({ inquiry, open, onToggle }: InquiryItemProps) {
  const answerInquiry = useAnswerInquiry();
  const [replyDraft, setReplyDraft] = useState('');
  const [error, setError] = useState('');
  const detailId = `inquiry-detail-${inquiry.id}`;

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!replyDraft.trim() || answerInquiry.isPending) return;

    setError('');
    try {
      await answerInquiry.mutateAsync({ id: inquiry.id, body: replyDraft.trim() });
      setReplyDraft('');
    } catch {
      setError('답변 등록에 실패했습니다. 내용을 확인하고 다시 시도해 주세요.');
    }
  }

  return (
    <article className={styles.item}>
      <button
        className={styles.itemToggle}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailId}
      >
        <Badge tone={inquiry.status === 'ANSWERED' ? 'green' : 'amber'}>
          {inquiry.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}
        </Badge>
        <span className={styles.itemTitle}>{inquiry.title}</span>
        <span className={styles.itemMeta}>
          {inquiry.companyName} · {inquiry.category} · {new Date(inquiry.createdAt).toLocaleDateString('ko-KR')}
        </span>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {open && (
        <div className={styles.detail} id={detailId}>
          <div className={styles.question}>
            <strong>문의 내용</strong>
            <p>{inquiry.body}</p>
          </div>
          <div className={styles.replies}>
            <h3>운영팀 답변 {inquiry.replies.length}건</h3>
            {inquiry.replies.length ? (
              inquiry.replies.map((reply) => (
                <div className={styles.reply} key={reply.id}>
                  <div className={styles.replyHeading}>
                    <strong>Carbon Bridge 운영팀</strong>
                    <span>{new Date(reply.createdAt).toLocaleString('ko-KR')}</span>
                  </div>
                  <p>{reply.body}</p>
                </div>
              ))
            ) : (
              <p className={styles.emptyReply}>아직 등록된 답변이 없습니다.</p>
            )}
          </div>
          <form className={styles.replyForm} onSubmit={submitReply}>
            <Field label="답변 작성">
              <textarea
                value={replyDraft}
                onChange={(event) => setReplyDraft(event.target.value)}
                placeholder="문의에 대한 답변을 입력하세요"
                rows={4}
              />
            </Field>
            {error && <p role="alert">{error}</p>}
            <div className={styles.buttonRow}>
              <Button type="submit" disabled={!replyDraft.trim() || answerInquiry.isPending}>
                {answerInquiry.isPending ? '등록 중...' : '답변 등록'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}

export function AdminInquiriesSection() {
  const inquiriesQuery = useAdminInquiries();
  const [openInquiryId, setOpenInquiryId] = useState<number | null>(null);

  if (inquiriesQuery.isPending) return <p>고객 문의를 불러오는 중...</p>;
  if (inquiriesQuery.isError) return <p role="alert">고객 문의를 불러오지 못했습니다.</p>;

  const inquiries = inquiriesQuery.data;
  const pendingCount = inquiries.filter((inquiry) => inquiry.status === 'PENDING').length;

  return (
    <Card>
      <CardHeader
        title="고객 문의 관리"
        subtitle={`전체 ${inquiries.length}건 · 답변 대기 ${pendingCount}건`}
      />
      {inquiries.length ? (
        inquiries.map((inquiry) => (
          <InquiryItem
            key={inquiry.id}
            inquiry={inquiry}
            open={openInquiryId === inquiry.id}
            onToggle={() => setOpenInquiryId(openInquiryId === inquiry.id ? null : inquiry.id)}
          />
        ))
      ) : (
        <EmptyState title="접수된 문의가 없습니다" text="기업 문의가 접수되면 여기에 표시됩니다." />
      )}
    </Card>
  );
}

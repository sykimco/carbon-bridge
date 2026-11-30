import { useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

import { usePrototype } from '../../../app/PrototypeContext';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Field } from '../../../components/ui/Field';
import type { Inquiry, InquiryReply } from '../../support/supportData';

import styles from './AdminInquiriesSection.module.css';

interface InquiryItemProps {
  inquiry: Inquiry;
  open: boolean;
  onToggle: () => void;
}

function InquiryItem({ inquiry, open, onToggle }: InquiryItemProps) {
  const { addInquiryReply, updateInquiryReply, deleteInquiryReply } = usePrototype();
  const [replyDraft, setReplyDraft] = useState('');
  const [editingReplyId, setEditingReplyId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [deletingReplyId, setDeletingReplyId] = useState<number | null>(null);
  const replies = inquiry.replies ?? [];
  const detailId = `inquiry-detail-${inquiry.id}`;

  const submitReply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!replyDraft.trim()) return;
    addInquiryReply(inquiry.id, replyDraft);
    setReplyDraft('');
  };

  const startEditing = (reply: InquiryReply) => {
    setEditingReplyId(reply.id);
    setEditDraft(reply.body);
    setDeletingReplyId(null);
  };

  const saveEdit = () => {
    if (editingReplyId === null || !editDraft.trim()) return;
    updateInquiryReply(inquiry.id, editingReplyId, editDraft);
    setEditingReplyId(null);
    setEditDraft('');
  };

  return (
    <article className={styles.item}>
      <button
        className={styles.itemToggle}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detailId}
      >
        <Badge tone={inquiry.status === '답변 완료' ? 'green' : 'amber'}>{inquiry.status}</Badge>
        <span className={styles.itemTitle}>{inquiry.title}</span>
        <span className={styles.itemMeta}>
          {inquiry.type} · {inquiry.date}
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
            <h3>운영팀 답변 {replies.length}건</h3>
            {replies.length ? (
              replies.map((reply) => (
                <div className={styles.reply} key={reply.id}>
                  <div className={styles.replyHeading}>
                    <strong>Carbon Bridge 운영팀</strong>
                    <span>{reply.date}</span>
                    {editingReplyId !== reply.id && (
                      <div className={styles.replyActions}>
                        <button onClick={() => startEditing(reply)}>수정</button>
                        <button
                          onClick={() => {
                            setDeletingReplyId(reply.id);
                            setEditingReplyId(null);
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </div>
                  {editingReplyId === reply.id ? (
                    <div className={styles.editReply}>
                      <Field label="답변 수정">
                        <textarea
                          value={editDraft}
                          onChange={(event) => setEditDraft(event.target.value)}
                          rows={4}
                        />
                      </Field>
                      <div className={styles.buttonRow}>
                        <Button variant="secondary" onClick={() => setEditingReplyId(null)}>
                          취소
                        </Button>
                        <Button onClick={saveEdit} disabled={!editDraft.trim()}>
                          변경 저장
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p>{reply.body}</p>
                  )}
                  {deletingReplyId === reply.id && (
                    <div className={styles.deleteConfirmation} role="alert">
                      <span>이 답변을 삭제할까요?</span>
                      <div className={styles.buttonRow}>
                        <Button variant="secondary" onClick={() => setDeletingReplyId(null)}>
                          취소
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => {
                            deleteInquiryReply(inquiry.id, reply.id);
                            setDeletingReplyId(null);
                          }}
                        >
                          삭제 확인
                        </Button>
                      </div>
                    </div>
                  )}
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
            <div className={styles.buttonRow}>
              <Button type="submit" disabled={!replyDraft.trim()}>
                답변 등록
              </Button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}

export function AdminInquiriesSection() {
  const { inquiries } = usePrototype();
  const [openInquiryId, setOpenInquiryId] = useState<number | null>(null);
  const pendingCount = inquiries.filter((inquiry) => inquiry.status === '답변 대기').length;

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

import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';

import { useAdminInquiries, useAnswerInquiry } from '../../features/inquiries/inquiryQueries';
import { SupportDetail, SupportNotFound } from '../support/components/SupportDetail';
import { InquiryThread } from '../support/components/InquiryThread';
import { formatDate, statusLabel } from '../support/supportFormat';

import detailStyles from '../support/components/SupportDetail.module.css';
import styles from './AdminInquiryDetailPage.module.css';

export function AdminInquiryDetailPage() {
  const { id: inquiryId } = useParams<{ id: string }>();
  const id = Number(inquiryId);
  // 관리자용 상세 API가 따로 없고 목록에 본문과 답변이 모두 들어 있다.
  const { data: inquiries, isPending, isError } = useAdminInquiries();
  const answerInquiry = useAnswerInquiry();
  const [body, setBody] = useState('');
  const [tried, setTried] = useState(false);

  if (isPending) return <p>문의를 불러오는 중...</p>;
  if (isError) return <p role="alert">문의를 불러오지 못했습니다.</p>;

  const inquiry = inquiries.find((item) => item.id === id);
  if (!inquiry) {
    return (
      <SupportNotFound
        title="문의를 찾을 수 없습니다"
        text="존재하지 않는 문의입니다."
        listPath="/admin/inquiries"
      />
    );
  }

  const answered = inquiry.status === 'ANSWERED';
  const noBody = tried && !body.trim();

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (answerInquiry.isPending) return;
    setTried(true);
    if (!body.trim()) return;
    answerInquiry.mutate(
      { id, body: body.trim() },
      {
        onSuccess: () => {
          setBody('');
          setTried(false);
        },
      },
    );
  };

  return (
    <SupportDetail
      title={inquiry.title}
      meta={
        <>
          <b className={answered ? detailStyles.answered : undefined}>
            {statusLabel[inquiry.status]}
          </b>{' '}
          · {inquiry.companyName} · {inquiry.category} · {formatDate(inquiry.createdAt)}
        </>
      }
      backTo={`/admin/inquiries?status=${inquiry.status}`}
      backLabel="문의 관리로"
    >
      <InquiryThread inquiry={inquiry} />
      <form className={styles.form} onSubmit={send} noValidate>
        <label>
          <span>{inquiry.replies.length ? '추가 답변' : '답변 쓰기'}</span>
          <textarea
            rows={7}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-invalid={noBody}
            aria-describedby={noBody ? 'reply-error' : undefined}
          />
          {noBody && (
            <small id="reply-error" className="u-field-error">
              답변을 입력해 주세요.
            </small>
          )}
        </label>
        {answerInquiry.isError && (
          <p role="alert" className="u-field-error">
            보내지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
        <button type="submit" disabled={answerInquiry.isPending}>
          {answerInquiry.isPending ? '보내는 중' : '답변 보내기'}
        </button>
      </form>
    </SupportDetail>
  );
}

import type { Inquiry } from '../../../features/inquiries/inquiryApi';
import { formatDate } from '../supportFormat';

import styles from './SupportDetail.module.css';

const time = { hour: '2-digit', minute: '2-digit', hour12: false } as const;

/** 문의 본문과 답변. 고객지원의 내 문의와 관리자 문의 관리가 함께 쓴다. */
export function InquiryThread({ inquiry }: { inquiry: Inquiry }) {
  return (
    <>
      <p className={styles.body}>{inquiry.body}</p>
      {inquiry.replies.map((reply) => (
        <section key={reply.id} className={styles.reply} aria-label="답변">
          <header>
            <strong>답변</strong>
            <span>
              {formatDate(reply.createdAt)}{' '}
              {new Date(reply.createdAt).toLocaleTimeString('ko-KR', time)}
            </span>
          </header>
          <p className={styles.body}>{reply.body}</p>
        </section>
      ))}
    </>
  );
}

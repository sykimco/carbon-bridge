import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useMyInquiries } from '../../../features/inquiries/inquiryQueries';
import { useNotices } from '../../../features/notices/noticeQueries';
import { faqs } from '../supportContent';
import { formatDate, statusLabel } from '../supportFormat';

import styles from './SupportLists.module.css';

export function SupportFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className={styles.faq}>
      {faqs.map((item, index) => {
        const open = openIndex === index;
        const Icon = open ? ChevronUp : ChevronDown;
        return (
          <div key={item.question}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? null : index)}
            >
              {item.question}
              <Icon size={20} aria-hidden="true" />
            </button>
            {open && <p>{item.answer}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** 고객지원과 관리자 공지 관리가 함께 쓴다. 제목을 누르면 basePath 아래의 상세로 간다. */
export function NoticeList({ basePath }: { basePath: string }) {
  const { data: notices, isPending, isError } = useNotices();

  if (isPending) return <p className={styles.message}>공지사항을 불러오는 중...</p>;
  if (isError) {
    return (
      <p className={styles.message} role="alert">
        공지사항을 불러오지 못했습니다.
      </p>
    );
  }
  if (!notices.length) return <p className={styles.message}>등록된 공지가 없습니다.</p>;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">제목</th>
          <th scope="col">등록일</th>
        </tr>
      </thead>
      <tbody>
        {notices.map((notice) => (
          <tr key={notice.id}>
            <th scope="row">
              {notice.important && <b className={styles.important}>중요</b>}
              <Link className={styles.title} to={`${basePath}/${notice.id}`}>
                {notice.title}
              </Link>
              <small>{formatDate(notice.createdAt)}</small>
            </th>
            <td>{formatDate(notice.createdAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SupportInquiries() {
  const { data: inquiries, isPending, isError } = useMyInquiries();

  if (isPending) return <p className={styles.message}>문의 내역을 불러오는 중...</p>;
  if (isError) {
    return (
      <p className={styles.message} role="alert">
        문의 내역을 불러오지 못했습니다.
      </p>
    );
  }
  if (!inquiries.length) return <p className={styles.message}>문의 내역이 없습니다.</p>;

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">제목</th>
          <th scope="col">유형</th>
          <th scope="col">상태</th>
          <th scope="col">문의일</th>
        </tr>
      </thead>
      <tbody>
        {inquiries.map((inquiry) => {
          const status = (
            <b className={inquiry.status === 'ANSWERED' ? styles.answered : undefined}>
              {statusLabel[inquiry.status]}
            </b>
          );
          return (
            <tr key={inquiry.id}>
              <th scope="row">
                <Link className={styles.title} to={`/support/inquiries/${inquiry.id}`}>
                  {inquiry.title}
                </Link>
                <small>
                  {status} · {inquiry.category} · {formatDate(inquiry.createdAt)}
                </small>
              </th>
              <td>{inquiry.category}</td>
              <td>{status}</td>
              <td>{formatDate(inquiry.createdAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

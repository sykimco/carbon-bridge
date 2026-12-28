import { useParams } from 'react-router-dom';

import { useMyInquiry } from '../../features/inquiries/inquiryQueries';

import { InquiryThread } from './components/InquiryThread';
import { SupportDetail, SupportNotFound } from './components/SupportDetail';
import { formatDate, statusLabel } from './supportFormat';

import styles from './components/SupportDetail.module.css';

export function InquiryDetailPage() {
  const { id: inquiryId } = useParams<{ id: string }>();
  const id = Number(inquiryId);
  const { data: inquiry, isPending, isError } = useMyInquiry(id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 문의 번호입니다.</p>;
  }
  if (isPending) return <p>문의를 불러오는 중...</p>;
  if (isError) {
    return (
      <SupportNotFound
        title="문의를 찾을 수 없습니다"
        text="우리 기업이 작성한 문의인지 확인해 주세요."
        listPath="/support/inquiries"
      />
    );
  }

  return (
    <SupportDetail
      title={inquiry.title}
      meta={
        <>
          <b className={inquiry.status === 'ANSWERED' ? styles.answered : undefined}>
            {statusLabel[inquiry.status]}
          </b>{' '}
          · {inquiry.category} · {formatDate(inquiry.createdAt)}
        </>
      }
      backTo="/support/inquiries"
      backLabel="내 문의로"
    >
      <InquiryThread inquiry={inquiry} />
    </SupportDetail>
  );
}

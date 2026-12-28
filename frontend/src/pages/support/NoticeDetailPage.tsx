import { useParams } from 'react-router-dom';

import { useNotice } from '../../features/notices/noticeQueries';

import { SupportDetail, SupportNotFound } from './components/SupportDetail';
import { formatDate } from './supportFormat';

import styles from './components/SupportDetail.module.css';

export function NoticeDetailPage() {
  const { id: noticeId } = useParams<{ id: string }>();
  const id = Number(noticeId);
  const { data: notice, isPending, isError } = useNotice(id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (isPending) return <p>공지를 불러오는 중...</p>;
  if (isError) {
    return (
      <SupportNotFound
        title="공지를 찾을 수 없습니다"
        text="삭제되었거나 존재하지 않는 공지입니다."
        listPath="/support/notices"
      />
    );
  }

  return (
    <SupportDetail
      title={notice.title}
      meta={
        <>
          {notice.important && (
            <>
              <b className={styles.important}>중요</b> ·{' '}
            </>
          )}
          {formatDate(notice.createdAt)}
        </>
      }
      backTo="/support/notices"
      backLabel="공지사항으로"
    >
      <p className={styles.body}>{notice.body}</p>
    </SupportDetail>
  );
}

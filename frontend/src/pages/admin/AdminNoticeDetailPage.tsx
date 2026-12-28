import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ActionMenu } from '../../components/ui/ActionMenu';
import { Button } from '../../components/ui/Button';
import { Dialog, DialogActions } from '../../components/ui/Dialog';
import { useDeleteNotice, useNotice } from '../../features/notices/noticeQueries';
import { SupportDetail, SupportNotFound } from '../support/components/SupportDetail';
import { formatDate } from '../support/supportFormat';

import detailStyles from '../support/components/SupportDetail.module.css';
import styles from './AdminNoticePages.module.css';

export function AdminNoticeDetailPage() {
  const navigate = useNavigate();
  const { id: noticeId } = useParams<{ id: string }>();
  const id = Number(noticeId);
  const { data: notice, isPending, isError } = useNotice(id);
  const deleteNotice = useDeleteNotice();
  const [confirming, setConfirming] = useState(false);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (isPending) return <p>공지를 불러오는 중...</p>;
  if (isError) {
    return (
      <SupportNotFound
        title="공지를 찾을 수 없습니다"
        text="삭제되었거나 존재하지 않는 공지입니다."
        listPath="/admin/notices"
      />
    );
  }

  return (
    <>
      <SupportDetail
        title={notice.title}
        meta={
          <>
            {notice.important && (
              <>
                <b className={detailStyles.important}>중요</b> ·{' '}
              </>
            )}
            {formatDate(notice.createdAt)}
          </>
        }
        backTo="/admin/notices"
        backLabel="공지 관리로"
        action={
          <ActionMenu
            title={notice.title}
            onEdit={() => navigate(`/admin/notices/${notice.id}/edit`)}
            onDelete={() => {
              deleteNotice.reset();
              setConfirming(true);
            }}
          />
        }
      >
        <p className={detailStyles.body}>{notice.body}</p>
      </SupportDetail>

      {confirming && (
        <Dialog title="이 공지를 삭제할까요?" onClose={() => setConfirming(false)}>
          <p>{notice.title}</p>
          <p>삭제하면 되돌릴 수 없습니다.</p>
          {deleteNotice.isError && <p role="alert">삭제하지 못했습니다. 다시 시도해 주세요.</p>}
          <DialogActions>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              취소
            </Button>
            <Button
              className={styles.confirm}
              disabled={deleteNotice.isPending}
              onClick={() =>
                deleteNotice.mutate(notice.id, { onSuccess: () => navigate('/admin/notices') })
              }
            >
              {deleteNotice.isPending ? '삭제 중...' : '삭제'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}

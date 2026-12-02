import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useDeleteNotice, useNotice } from '../../features/notices/noticeQueries';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './AdminNoticePages.module.css';

export function AdminNoticeDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const noticeId = Number(id);
  const noticeQuery = useNotice(noticeId);
  const deleteNotice = useDeleteNotice();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const notice = noticeQuery.data;

  if (!Number.isSafeInteger(noticeId) || noticeId <= 0) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (noticeQuery.isPending) return <p>공지를 불러오는 중...</p>;

  if (noticeQuery.isError || !notice) {
    return (
      <Card>
        <EmptyState
          title="공지를 찾을 수 없습니다"
          text="삭제되었거나 존재하지 않는 공지입니다."
          action={<Button onClick={() => navigate('/admin/notices')}>목록으로</Button>}
        />
      </Card>
    );
  }

  return (
    <>
      <PageHeading
        eyebrow="ADMIN CONSOLE"
        title="공지 상세"
        description="등록된 공지 내용을 확인하고 관리하세요."
      />
      <Card>
        <CardHeader
          title={notice.title}
          subtitle={`${new Date(notice.createdAt).toLocaleDateString('ko-KR')} · Carbon Bridge 운영팀`}
          action={notice.important ? <Badge tone="amber">중요</Badge> : undefined}
        />
        <p className={styles.body}>{notice.body}</p>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={() => navigate('/admin/notices')}>
            목록으로
          </Button>
          <div className={styles.actionGroup}>
            <Button
              variant="secondary"
              onClick={() => navigate(`/admin/notices/${notice.id}/edit`)}
            >
              수정
            </Button>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              삭제
            </Button>
          </div>
        </div>
        {confirmDelete && (
          <div className={styles.deleteConfirmation} role="alert">
            <span>이 공지를 삭제할까요? 삭제한 내용은 되돌릴 수 없습니다.</span>
            <div className={styles.actionGroup}>
              <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                취소
              </Button>
              <Button
                variant="danger"
                disabled={deleteNotice.isPending}
                onClick={() => {
                  deleteNotice.mutate(notice.id, {
                    onSuccess: () => navigate('/admin/notices'),
                  });
                }}
              >
                {deleteNotice.isPending ? '삭제 중...' : '삭제 확인'}
              </Button>
            </div>
            {deleteNotice.isError && <p role="alert">공지를 삭제하지 못했습니다. 다시 시도해 주세요.</p>}
          </div>
        )}
      </Card>
    </>
  );
}

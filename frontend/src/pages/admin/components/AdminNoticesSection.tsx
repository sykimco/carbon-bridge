import { ArrowRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useNotices } from '../../../features/notices/noticeQueries';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';

import styles from './AdminSections.module.css';

export function AdminNoticesSection() {
  const navigate = useNavigate();
  const { data: notices = [], isPending, isError } = useNotices();

  return (
    <Card>
      <CardHeader
        title="공지사항 관리"
        subtitle="제목을 선택해 공지 내용을 확인하고 수정하세요."
        action={
          <Button onClick={() => navigate('/admin/notices/new')}>
            <Plus size={13} /> 공지 작성
          </Button>
        }
      />
      {isPending ? (
        <p>공지사항을 불러오는 중...</p>
      ) : isError ? (
        <p role="alert">공지사항을 불러오지 못했습니다.</p>
      ) : notices.length ? (
        <div className={styles.noticeList}>
          {notices.map((notice) => (
            <button
              className={styles.noticeRow}
              key={notice.id}
              onClick={() => navigate(`/admin/notices/${notice.id}`)}
            >
              <span className={styles.noticeRowTitle}>
                {notice.important && <Badge tone="amber">중요</Badge>}
                <strong>{notice.title}</strong>
              </span>
              <span className={styles.noticeRowDate}>{new Date(notice.createdAt).toLocaleDateString('ko-KR')}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : (
        <EmptyState
          title="등록된 공지가 없습니다"
          text="새 공지를 작성해 기업 사용자에게 안내하세요."
        />
      )}
    </Card>
  );
}

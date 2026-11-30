import { ArrowRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { usePrototype } from '../../../app/PrototypeContext';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';

import styles from './AdminSections.module.css';

export function AdminNoticesSection() {
  const navigate = useNavigate();
  const { notices } = usePrototype();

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
      {notices.length ? (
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
              <span className={styles.noticeRowDate}>{notice.date}</span>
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

import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useCreateNotice, useNotice, useUpdateNotice } from '../../features/notices/noticeQueries';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field } from '../../components/ui/Field';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './AdminNoticePages.module.css';

export function AdminNoticeFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const editing = id !== undefined;
  const noticeId = Number(id);
  const noticeQuery = useNotice(noticeId);
  const createNotice = useCreateNotice();
  const updateNotice = useUpdateNotice();
  const notice = noticeQuery.data;
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [important, setImportant] = useState(false);

  useEffect(() => {
    setTitle(notice?.title ?? '');
    setBody(notice?.body ?? '');
    setImportant(notice?.important ?? false);
  }, [notice?.id, notice?.title, notice?.body, notice?.important]);

  if (editing && (!Number.isSafeInteger(noticeId) || noticeId <= 0)) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (editing && noticeQuery.isPending) return <p>공지를 불러오는 중...</p>;

  if (editing && noticeQuery.isError) {
    return (
      <Card>
        <EmptyState
          title="공지를 찾을 수 없습니다"
          text="수정할 공지가 존재하지 않습니다."
          action={<Button onClick={() => navigate('/admin/notices')}>목록으로</Button>}
        />
      </Card>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle || !trimmedBody) return;

    const value = { title: trimmedTitle, body: trimmedBody, important };
    try {
      const saved = notice
        ? await updateNotice.mutateAsync({ id: notice.id, input: value })
        : await createNotice.mutateAsync(value);
      navigate(`/admin/notices/${saved.id}`);
    } catch {
      // 입력값을 유지하고 아래에 실패 메시지를 표시한다.
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="ADMIN CONSOLE"
        title={editing ? '공지 수정' : '공지 작성'}
        description="제목과 내용을 작성해 기업 사용자에게 안내하세요."
      />
      <Card>
        <CardHeader title={editing ? '공지 수정' : '새 공지 작성'} />
        <form className={styles.form} onSubmit={handleSubmit}>
          <Field label="제목 *">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="공지 제목을 입력하세요"
              maxLength={120}
              required
            />
          </Field>
          <Field label="내용 *">
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="공지 내용을 입력하세요"
              rows={10}
              required
            />
          </Field>
          <label className={styles.importantField}>
            <input
              type="checkbox"
              checked={important}
              onChange={(event) => setImportant(event.target.checked)}
            />
            중요 공지로 표시
          </label>
          <div className={styles.formFooter}>
            <span role="alert">
              {(createNotice.isError || updateNotice.isError) && '공지를 저장하지 못했습니다. 다시 시도해 주세요.'}
            </span>
            <div className={styles.actionGroup}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(notice ? `/admin/notices/${notice.id}` : '/admin/notices')}
              >
                취소
              </Button>
              <Button type="submit" disabled={createNotice.isPending || updateNotice.isPending}>
                {createNotice.isPending || updateNotice.isPending ? '저장 중...' : editing ? '변경 저장' : '공지 등록'}
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </>
  );
}

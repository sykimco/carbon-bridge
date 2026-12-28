import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useCreateNotice, useNotice, useUpdateNotice } from '../../features/notices/noticeQueries';
import { SupportDetail, SupportNotFound } from '../support/components/SupportDetail';

import styles from './AdminNoticePages.module.css';

export function AdminNoticeFormPage() {
  const navigate = useNavigate();
  const { id: noticeId } = useParams<{ id: string }>();
  const editing = noticeId !== undefined;
  const id = Number(noticeId);
  const noticeQuery = useNotice(id);
  const createNotice = useCreateNotice();
  const updateNotice = useUpdateNotice();
  const notice = noticeQuery.data;
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [important, setImportant] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setTitle(notice?.title ?? '');
    setBody(notice?.body ?? '');
    setImportant(notice?.important ?? false);
  }, [notice?.id, notice?.title, notice?.body, notice?.important]);

  // 등록을 눌렀는데 빠진 칸이 있으면 첫 번째 칸으로 옮긴다.
  useEffect(() => {
    if (attempts) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempts]);

  if (editing && (!Number.isSafeInteger(id) || id <= 0)) {
    return <p role="alert">올바르지 않은 공지 번호입니다.</p>;
  }
  if (editing && noticeQuery.isPending) return <p>공지를 불러오는 중...</p>;
  if (editing && noticeQuery.isError) {
    return (
      <SupportNotFound
        title="공지를 찾을 수 없습니다"
        text="수정할 공지가 존재하지 않습니다."
        listPath="/admin/notices"
      />
    );
  }

  const mutation = editing ? updateNotice : createNotice;
  const noTitle = attempts > 0 && !title.trim();
  const noBody = attempts > 0 && !body.trim();
  const backTo = editing ? `/admin/notices/${id}` : '/admin/notices';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    if (!title.trim() || !body.trim()) {
      setAttempts((count) => count + 1);
      return;
    }

    const input = { title: title.trim(), body: body.trim(), important };
    if (editing) {
      updateNotice.mutate({ id, input }, { onSuccess: () => navigate(backTo) });
    } else {
      createNotice.mutate(input, {
        onSuccess: (created) => navigate(`/admin/notices/${created.id}`),
      });
    }
  };

  return (
    <SupportDetail
      title={editing ? '공지 수정' : '공지 작성'}
      backTo={backTo}
      backLabel={editing ? '공지로' : '공지 관리로'}
    >
      <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
        <label className={styles.field}>
          <span>제목</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            aria-invalid={noTitle}
            aria-describedby={noTitle ? 'notice-title-error' : undefined}
          />
          {noTitle && (
            <small id="notice-title-error" className="u-field-error">
              제목을 입력해 주세요.
            </small>
          )}
        </label>
        <label className={styles.field}>
          <span>내용</span>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={10}
            aria-invalid={noBody}
            aria-describedby={noBody ? 'notice-body-error' : undefined}
          />
          {noBody && (
            <small id="notice-body-error" className="u-field-error">
              내용을 입력해 주세요.
            </small>
          )}
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={important}
            onChange={(event) => setImportant(event.target.checked)}
          />
          중요 공지
        </label>
        {mutation.isError && (
          <p role="alert" className="u-field-error">
            저장하지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
        <div className={styles.actions}>
          <Link to={backTo}>취소</Link>
          <button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? '저장 중' : editing ? '저장' : '등록'}
          </button>
        </div>
      </form>
    </SupportDetail>
  );
}

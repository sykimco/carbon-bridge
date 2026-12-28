import { useId, useState, type FormEvent } from 'react';

import { useRequestVerification } from '../../../features/company/companyQueries';

import styles from '../CompanyPage.module.css';

const maxBytes = 10 * 1024 * 1024;

function fileError(file: File | undefined) {
  if (!file) return 'PDF 파일을 선택해 주세요.';
  if (!file.name.toLowerCase().endsWith('.pdf')) return 'PDF 파일만 올릴 수 있습니다.';
  if (file.size > maxBytes) return '10MB보다 작은 파일을 선택해 주세요.';
  return '';
}

/** 할당 대상임을 보여 주는 PDF를 골라 인증을 신청한다. */
export function VerificationRequestForm({ onClose }: { onClose: () => void }) {
  const request = useRequestVerification();
  const [file, setFile] = useState<File>();
  const [error, setError] = useState('');
  const id = useId();

  const choose = (chosen: File | undefined) => {
    // 파일 창을 그냥 닫으면 앞서 고른 파일을 그대로 둔다.
    if (!chosen) return;
    request.reset();
    setFile(chosen);
    setError(fileError(chosen));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const invalid = fileError(file);
    setError(invalid);
    if (!file || invalid || request.isPending) return;
    request.mutate(file, { onSuccess: onClose });
  };

  const message = request.isError ? '신청하지 못했습니다. 잠시 후 다시 시도해 주세요.' : error;

  return (
    <form className={`${styles.form} ${styles.requestForm}`} onSubmit={submit} noValidate>
      <label>
        <span>배출권 할당 대상임을 보여 주는 서류</span>
        <span className={styles.file}>
          <input
            type="file"
            accept="application/pdf,.pdf"
            autoFocus
            onChange={(event) => choose(event.target.files?.[0])}
            aria-invalid={!!message}
            aria-describedby={`${id}-help ${id}-error`}
          />
          <b aria-hidden="true">파일 선택</b>
          <span>{file?.name ?? '선택한 파일 없음'}</span>
        </span>
      </label>
      <p id={`${id}-error`} role="alert" className={`u-field-error ${styles.fileError}`}>
        {message}
      </p>
      <p id={`${id}-help`} className={styles.fileHelp}>
        PDF 1개, 10MB까지 올릴 수 있습니다. 서류는 관리자만 볼 수 있고 심사가 끝나면 삭제합니다.
      </p>
      <div className={styles.actions}>
        <button type="button" onClick={onClose} disabled={request.isPending}>
          취소
        </button>
        <button type="submit" className={styles.primary} disabled={request.isPending}>
          {request.isPending ? '신청 중' : '신청'}
        </button>
      </div>
    </form>
  );
}

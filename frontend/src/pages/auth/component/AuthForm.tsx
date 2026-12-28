import type { FormEvent, ReactNode, Ref } from 'react';
import { Link } from 'react-router-dom';

import styles from './AuthForm.module.css';

interface AuthFormProps {
  formRef?: Ref<HTMLFormElement>;
  submitLabel: string;
  submitting: boolean;
  onSubmit: () => void;
  /** 로그인과 회원가입 사이를 오가는 안내 */
  switchText: string;
  switchLabel: string;
  switchTo: string;
  children: ReactNode;
}

/** 로그인과 회원가입 폼의 공통 부분: 제출 버튼과 서로 오가는 링크. */
export function AuthForm({
  formRef,
  submitLabel,
  submitting,
  onSubmit,
  switchText,
  switchLabel,
  switchTo,
  children,
}: AuthFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!submitting) onSubmit();
  };

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
      {children}
      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? `${submitLabel} 중...` : submitLabel}
      </button>
      <p className={styles.switch}>
        {switchText} <Link to={switchTo}>{switchLabel}</Link>
      </p>
    </form>
  );
}

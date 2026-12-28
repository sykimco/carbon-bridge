import { useId, type InputHTMLAttributes } from 'react';

import { FormMessage, type Message } from './FormMessage';

import styles from './TextField.module.css';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: Message;
  /** 확인이 끝난 값이면 초록 테두리로 보여준다. */
  confirmed?: boolean;
}

export function TextField({ label, error, confirmed = false, ...input }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={confirmed ? styles.confirmed : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...input}
      />
      {error && <FormMessage id={errorId} message={error} />}
    </div>
  );
}

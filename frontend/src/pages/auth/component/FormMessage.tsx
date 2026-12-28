import { Check, CircleAlert } from 'lucide-react';

import styles from './FormMessage.module.css';

export interface Message {
  title: string;
  detail?: string;
}

/** 입력 아래에 붙는 안내. 색만으로 구분하지 않도록 아이콘과 문구를 함께 쓴다. */
export function FormMessage({
  id,
  tone = 'error',
  message,
}: {
  id?: string;
  tone?: 'error' | 'success' | 'neutral';
  message: Message;
}) {
  const Icon = tone === 'success' ? Check : CircleAlert;
  return (
    <p
      id={id}
      className={`${styles.message} ${styles[tone]}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={16} aria-hidden="true" />
      <span>
        <strong>{message.title}</strong>
        {message.detail && <span>{message.detail}</span>}
      </span>
    </p>
  );
}

import type { ReactNode } from 'react';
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
  icon,
  message,
}: {
  id?: string;
  tone?: 'error' | 'success' | 'neutral' | 'accent';
  /** 정하지 않으면 tone에 맞는 아이콘을 쓴다. */
  icon?: ReactNode;
  message: Message;
}) {
  const Icon = tone === 'success' ? Check : CircleAlert;
  return (
    <p
      id={id}
      className={`${styles.message} ${styles[tone]}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {icon ?? <Icon size={16} aria-hidden="true" />}
      <span>
        <strong>{message.title}</strong>
        {message.detail && <span>{message.detail}</span>}
      </span>
    </p>
  );
}

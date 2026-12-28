import type { ReactNode } from 'react';
import styles from './Card.module.css';

/** plain은 테두리 없이 표가 바로 놓이는 목록 화면에 쓴다. */
export function Card({
  children,
  className = '',
  plain = false,
}: {
  children: ReactNode;
  className?: string;
  plain?: boolean;
}) {
  return (
    <section className={`${plain ? styles.plain : styles.card} ${className}`}>{children}</section>
  );
}

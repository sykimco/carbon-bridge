import type { ReactNode } from 'react';
import styles from './EmptyState.module.css';

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <div className={styles.emptyMark}>—</div>
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  );
}

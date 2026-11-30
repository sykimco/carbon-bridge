import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

export function Button({
  children,
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  return (
    <button {...props} className={`${styles.button} ${styles[variant]} ${props.className || ''}`}>
      {children}
    </button>
  );
}

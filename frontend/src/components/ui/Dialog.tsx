import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

import styles from './Dialog.module.css';

interface DialogProps {
  title: string;
  onClose: () => void;
  /** 답을 고르는 창이 아니라 내용을 보는 넓은 창. 제목 옆에 닫기 버튼이 붙는다. */
  viewer?: boolean;
  children: ReactNode;
}

/** 화면에 있는 동안 열려 있는 창. 닫으려면 onClose에서 렌더링을 멈춘다. */
export function Dialog({ title, onClose, viewer = false, children }: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<Element | null>(null);

  useEffect(() => {
    openerRef.current ??= document.activeElement;
    if (!dialogRef.current?.open) dialogRef.current?.showModal();

    return () => {
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${viewer ? styles.viewer : ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId}>{title}</h2>
      {viewer && (
        <button type="button" className={styles.close} aria-label="닫기" onClick={onClose}>
          <X size={22} aria-hidden="true" />
        </button>
      )}
      {children}
    </dialog>
  );
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}

import { useEffect, useRef, useState } from 'react';
import { Ellipsis } from 'lucide-react';

import styles from './ListingActionMenu.module.css';

interface ListingActionMenuProps {
  title: string;
  /** 모집이 끝난 매물은 수정할 수 없어 넘기지 않는다. */
  onEdit?: () => void;
  onDelete: () => void;
}

export function ListingActionMenu({ title, onEdit, onDelete }: ListingActionMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // 메뉴 항목이 사라지기 전에 포커스를 ⋯ 버튼으로 돌려놓는다.
  const close = () => {
    buttonRef.current?.focus();
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${open ? styles.opened : ''}`}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') close();
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-label={`${title} 관리 메뉴`}
        onClick={() => setOpen(!open)}
      >
        <Ellipsis size={20} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.menu}>
          {onEdit && (
            <button type="button" onClick={onEdit}>
              수정
            </button>
          )}
          <button
            type="button"
            className={styles.delete}
            onClick={() => {
              close();
              onDelete();
            }}
          >
            삭제
          </button>
        </div>
      )}
    </div>
  );
}

import { ChevronDown } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { useLogout } from '../../features/auth/authQueries';

import { usePopover } from './usePopover';

import styles from './AccountMenu.module.css';

interface AccountMenuProps {
  name: string;
  detail?: string;
  /** 관리자에게는 기업 정보가 없다. */
  companyPath?: string;
}

export function AccountMenu({ name, detail, companyPath }: AccountMenuProps) {
  const navigate = useNavigate();
  const logoutMutation = useLogout();
  const { open, setOpen, rootRef, buttonRef } = usePopover();

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-label={`계정 메뉴, ${name}`}
        onClick={() => setOpen(!open)}
      >
        <span>
          <strong>{name}</strong>
          {detail && <small>{detail}</small>}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.menu}>
          {companyPath && (
            <Link to={companyPath} onClick={() => setOpen(false)}>
              기업 정보
            </Link>
          )}
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() =>
              logoutMutation.mutate(undefined, { onSuccess: () => navigate('/login') })
            }
          >
            로그아웃
          </button>
          {logoutMutation.isError && (
            <p role="alert">로그아웃하지 못했습니다. 다시 시도해 주세요.</p>
          )}
        </div>
      )}
    </div>
  );
}

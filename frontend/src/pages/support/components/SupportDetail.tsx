import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';

import styles from './SupportDetail.module.css';

export function SupportDetail({
  title,
  meta,
  backTo,
  backLabel,
  action,
  children,
}: {
  title: string;
  meta?: ReactNode;
  backTo: string;
  backLabel: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`u-page ${styles.page}`}>
      <header className={`u-detail-heading ${styles.heading}`}>
        <Link className="u-back" to={backTo} aria-label={backLabel}>
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div>
          <h1>{title}</h1>
          {meta && <p>{meta}</p>}
        </div>
        {action}
      </header>
      <article className={`u-box ${styles.card}`}>{children}</article>
    </div>
  );
}

export function SupportNotFound({
  title,
  text,
  listPath,
}: {
  title: string;
  text: string;
  listPath: string;
}) {
  const navigate = useNavigate();
  return (
    <EmptyState
      title={title}
      text={text}
      action={<Button onClick={() => navigate(listPath)}>목록으로</Button>}
    />
  );
}

import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import styles from '../AdminDetail.module.css';

/** 관리자 상세 화면의 틀. 왼쪽은 내용, 오른쪽은 처리 칸이다. */
export function AdminDetail({
  title,
  meta,
  backTo,
  backLabel,
  side,
  children,
}: {
  title: string;
  meta: ReactNode;
  backTo: string;
  backLabel: string;
  side: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`u-page ${styles.page}`}>
      <header className="u-detail-heading">
        <Link className="u-back" to={backTo} aria-label={backLabel}>
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div>
          <h1>{title}</h1>
          <p>{meta}</p>
        </div>
      </header>
      <div className="u-columns">
        <div className={styles.stack}>{children}</div>
        <div className={styles.stack}>{side}</div>
      </div>
    </div>
  );
}

export function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className={styles.facts}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

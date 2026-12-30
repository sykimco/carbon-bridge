import type { ReactNode } from 'react';

import styles from './StatusCard.module.css';

/** 처리 현황 화면의 상자. 제목 줄 오른쪽에 범례나 링크를 둔다. */
export function StatusCard({
  title,
  aside,
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`u-box ${styles.card}`}>
      <header>
        <h2>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function StatusEmpty({ children }: { children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

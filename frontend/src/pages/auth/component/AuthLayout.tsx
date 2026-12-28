import type { ReactNode } from 'react';

import styles from './AuthLayout.module.css';

interface AuthLayoutProps {
  title: string;
  /** 칸이 많은 회원가입에서 쓴다. */
  wide?: boolean;
  children: ReactNode;
}

/** 로그인과 회원가입이 함께 쓰는 틀. 왼쪽은 소개, 오른쪽은 폼이다. */
export function AuthLayout({ title, wide = false, children }: AuthLayoutProps) {
  return (
    <div className={styles.page}>
      <aside className={styles.intro}>
        <strong>Carbon Bridge</strong>
        <p>
          기업 간 탄소배출권
          <br />
          거래 조건을 협의하세요
        </p>
        <small>© 2026 Carbon Bridge</small>
      </aside>
      <main className={styles.main}>
        <div className={`${styles.panel} ${wide ? styles.wide : ''}`}>
          <h1 className="u-page-title">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

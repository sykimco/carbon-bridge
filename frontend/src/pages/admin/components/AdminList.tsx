import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';

import styles from './AdminList.module.css';

export interface AdminListTab<T> {
  /** 주소의 ?status= 값. 첫 번째 탭이 기본이다. */
  key: string;
  label: string;
  matches: (item: T) => boolean;
}

interface AdminListProps<T> {
  title: string;
  /** 제목 줄에 탭 같은 것이 더 있을 때 넘긴다. 없으면 title만 보여준다. */
  heading?: ReactNode;
  items: T[];
  tabs: readonly AdminListTab<T>[];
  query: string;
  onQuery: (query: string) => void;
  searchLabel: string;
  textOf: (item: T) => string;
  children: (visible: T[]) => ReactNode;
}

/** 관리자 목록 화면의 제목, 탭, 검색. 표는 화면마다 다르므로 children으로 받는다. */
export function AdminList<T>({
  title,
  heading,
  items,
  tabs,
  query,
  onQuery,
  searchLabel,
  textOf,
  children,
}: AdminListProps<T>) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabs.find((item) => item.key === searchParams.get('status')) ?? tabs[0];
  const search = query.trim().toLowerCase();
  const matched = items.filter((item) => textOf(item).toLowerCase().includes(search));
  const visible = matched.filter(tab.matches);

  return (
    <div className="u-page">
      {heading ?? <h1 className="u-page-title">{title}</h1>}
      <section className={styles.card} aria-label={`${title} 목록`}>
        <div className="u-list-bar">
          <div className="u-tabs" role="group" aria-label="상태">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item === tab}
                onClick={() => setSearchParams({ status: item.key }, { replace: true })}
              >
                {item.label} {matched.filter(item.matches).length}
              </button>
            ))}
          </div>
          <input
            className="u-search"
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder={`${searchLabel} 검색`}
            aria-label={`${searchLabel} 검색`}
          />
        </div>
        {visible.length > 0 ? (
          children(visible)
        ) : (
          <p className="u-empty">
            {search ? '조건에 맞는 항목이 없습니다.' : '해당하는 항목이 없습니다.'}
          </p>
        )}
      </section>
    </div>
  );
}

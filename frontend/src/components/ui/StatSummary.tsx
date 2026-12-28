import { Link } from 'react-router-dom';

import styles from './StatSummary.module.css';

export interface Stat {
  label: string;
  value: string;
  meta: string;
  /** 있으면 칸 전체를 눌러 이동한다. */
  to?: string;
}

export function StatSummary({ stats }: { stats: Stat[] }) {
  return (
    <dl className={styles.summary}>
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.to ? <Link to={stat.to}>{stat.label}</Link> : stat.label}</dt>
          <dd>
            <strong>{stat.value}</strong>
            <small>{stat.meta}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}

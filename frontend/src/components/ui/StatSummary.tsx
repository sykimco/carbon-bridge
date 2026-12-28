import styles from './StatSummary.module.css';

export interface Stat {
  label: string;
  value: string;
  meta: string;
}

export function StatSummary({ stats }: { stats: Stat[] }) {
  return (
    <dl className={styles.summary}>
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>
            <strong>{stat.value}</strong>
            <small>{stat.meta}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}

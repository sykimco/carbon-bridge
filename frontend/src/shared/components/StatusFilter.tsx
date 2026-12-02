import styles from './StatusFilter.module.css';

export interface StatusFilterOption<T extends string> {
  value: T;
  label: string;
}

interface StatusFilterProps<T extends string> {
  label: string;
  options: readonly StatusFilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function StatusFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: StatusFilterProps<T>) {
  return (
    <select
      className={styles.select}
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}

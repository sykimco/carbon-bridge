import type { ListingResponse } from '../../../features/listings/listingApi';
import { sortOptions, type FilterKey, type MarketFilterValues } from '../marketFilters';

import styles from './MarketFilters.module.css';

interface MarketFiltersProps {
  filters: MarketFilterValues;
  matched: ListingResponse[];
  onChange: (key: FilterKey, value: string) => void;
  onClear: () => void;
}

const sideTabs = [
  { label: '전체', side: '', param: '' },
  { label: '매도', side: 'SELL', param: '매도' },
  { label: '매수', side: 'BUY', param: '매수' },
] as const;

export function MarketFilters({ filters, matched, onChange, onClear }: MarketFiltersProps) {
  const { side, year, minQuantity, sort, query } = filters;
  const hasFilter = Boolean(side || year || minQuantity || query);

  return (
    <div className={styles.bar}>
      {/* 좁은 화면에서는 위쪽 바의 검색창이 숨겨지므로 여기에서 검색한다. */}
      <input
        className={styles.search}
        type="search"
        value={query}
        onChange={(event) => onChange('q', event.target.value)}
        placeholder="기업명, 매물 검색"
        aria-label="매물 검색"
      />
      <div className={styles.tabs} role="group" aria-label="거래 구분">
        {sideTabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            className={side === tab.side ? styles.selected : ''}
            aria-pressed={side === tab.side}
            onClick={() => onChange('side', tab.param)}
          >
            {tab.label}{' '}
            {tab.side ? matched.filter((item) => item.side === tab.side).length : matched.length}
          </button>
        ))}
      </div>
      <div className={styles.selects}>
        {hasFilter && (
          <button type="button" className={styles.clear} onClick={onClear}>
            {query ? `‘${query}’ 검색 지우기` : '조건 지우기'}
          </button>
        )}
        <select
          value={year}
          onChange={(event) => onChange('year', event.target.value)}
          aria-label="대상 연도"
        >
          <option value="">전체 연도</option>
          <option value="2026">2026년</option>
          <option value="2025">2025년</option>
          <option value="2024">2024년</option>
        </select>
        <select
          value={minQuantity}
          onChange={(event) => onChange('minQuantity', event.target.value)}
          aria-label="최소 수량"
        >
          <option value="">전체 수량</option>
          <option value="5000">5,000 t 이상</option>
          <option value="10000">10,000 t 이상</option>
        </select>
        <select
          value={sort}
          onChange={(event) =>
            onChange('sort', event.target.value === sortOptions[0] ? '' : event.target.value)
          }
          aria-label="정렬"
        >
          {sortOptions.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

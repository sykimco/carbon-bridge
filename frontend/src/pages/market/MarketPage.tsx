import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { useMarketListings } from '../../features/listings/listingQueries';

import { ListingResults } from './components/ListingResults';
import { MarketFilters } from './components/MarketFilters';
import { MarketSummary } from './components/MarketSummary';
import { filterListings, readFilters, type FilterKey } from './marketFilters';
import { useClosingPrices } from './useClosingPrices';

import styles from './MarketPage.module.css';

export function MarketPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: listings = [], isPending, isError } = useMarketListings();
  const closingPrices = useClosingPrices();
  const filters = readFilters(searchParams);

  // 매도·매수 탭의 건수는 나머지 조건을 적용한 뒤에 센다.
  const matched = useMemo(
    () => filterListings(listings, readFilters(searchParams)),
    [listings, searchParams],
  );
  const visible = filters.side ? matched.filter((item) => item.side === filters.side) : matched;

  const updateFilter = (key: FilterKey, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const clearFilters = () => setSearchParams({}, { replace: true });

  if (isPending) return <p>매물을 불러오는 중...</p>;
  if (isError) return <p role="alert">매물을 불러오지 못했습니다.</p>;

  return (
    <div className={styles.market}>
      <header className={styles.heading}>
        <h1>거래 마켓</h1>
        <Button className={styles.registerButton} onClick={() => navigate('/my/listings/new')}>
          매물 등록
        </Button>
      </header>

      <MarketSummary listings={listings} year={filters.year} closingPrices={closingPrices} />

      <Card>
        <MarketFilters
          filters={filters}
          matched={matched}
          onChange={updateFilter}
          onClear={clearFilters}
        />
        {visible.length > 0 ? (
          <ListingResults listings={visible} closingPrices={closingPrices} />
        ) : (
          <EmptyState
            title="조건에 맞는 매물이 없습니다"
            text="조건을 줄이거나 직접 매물을 등록해 보세요."
          />
        )}
      </Card>

      <p className={styles.footnote}>
        가격과 수량은 등록 기업의 희망 조건입니다. 신원 인증은 배출권 보유 수량을 보증하지 않습니다.
      </p>
    </div>
  );
}

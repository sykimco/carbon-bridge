import { useMemo } from 'react';
import { ArrowRight, Filter, Plus, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMarketListings } from '../../features/listings/listingQueries';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';
import type { ListingSide } from '../../shared/types';

import styles from './MarketPage.module.css';
export function MarketPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: listings = [], isPending, isError} = useMarketListings();
  const sideParam = searchParams.get('side');
  const side: '전체' | ListingSide =
    sideParam === '매도' || sideParam === '매수' ? sideParam : '전체';
  const year = searchParams.get('year') ?? '전체 연도';
  const sort = searchParams.get('sort') ?? '최신순';
  const query = searchParams.get('q') ?? '';
  const minQuantity = searchParams.get('minQuantity') ?? '';

  

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const filtered = useMemo(() => {
  const items = listings.filter(
      (item) =>
        (side === '전체' ||
          item.side === (side === '매도' ? 'SELL' : 'BUY')) &&
        (year === '전체 연도' || item.vintageYear.toString() === year) &&
        (!minQuantity || item.quantity >= Number(minQuantity)) &&
        `${item.title} ${item.companyName} ${item.vintageYear}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    );

    return items.sort((a, b) =>
      sort === '낮은 가격순'
        ? a.unitPrice - b.unitPrice
        : sort === '많은 수량순'
          ? b.quantity - a.quantity
          : b.id - a.id,
    );
  }, [listings, side, year, sort, query, minQuantity]);

  const marketableListings = listings;

  if(isPending) return <p>매물 불러오는 중...</p>;
  if(isError) return <p role='alert'>매물을 불러오지 못했습니다.</p>;

  return (
    <>
      <PageHeading
        eyebrow="MARKET / KAU"
        title="거래 마켓"
        description="기업의 탄소배출권 매도·매수 매물을 탐색하세요."
        action={
          <Button onClick={() => navigate('/my/listings/new')}>
            <Plus size={13} /> 거래 등록
          </Button>
        }
      />
      <div className={styles.marketSummary}>
        <div>
          <span>모집 중인 매물</span>
          <strong>{marketableListings.length.toString().padStart(2, '0')}</strong>
          <small>건</small>
        </div>
        <div>
          <span>매도 매물</span>
          <strong>
            {marketableListings
              .filter((item) => item.side === 'SELL')
              .length.toString()
              .padStart(2, '0')}
          </strong>
          <small>건</small>
        </div>
        <div>
          <span>매수 매물</span>
          <strong>
            {marketableListings
              .filter((item) => item.side === 'BUY')
              .length.toString()
              .padStart(2, '0')}
          </strong>
          <small>건</small>
        </div>
        <p>
          거래 상품: KAU 할당배출권
          <br />
          가격과 수량은 게시 기업의 희망 조건입니다.
        </p>
      </div>
      <Card>
        <div className={styles.filterBar}>
          <div className={styles.tabGroup}>
            {(['전체', '매도', '매수'] as const).map((value) => (
              <button
                key={value}
                className={side === value ? styles.selected : ''}
                onClick={() => updateFilter('side', value === '전체' ? '' : value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className={styles.filters}>
            <div className={styles.searchBox}>
              <Search size={13} />
              <input
                value={query}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="기업명, 게시물 검색"
                aria-label="매물 검색"
              />
            </div>
            <select
              value={year}
              onChange={(e) =>
                updateFilter('year', e.target.value === '전체 연도' ? '' : e.target.value)
              }
              aria-label="대상 연도"
            >
              <option>전체 연도</option>
              <option>2026</option>
              <option>2025</option>
              <option>2024</option>
            </select>
            <select
              value={minQuantity}
              onChange={(e) => updateFilter('minQuantity', e.target.value)}
              aria-label="최소 수량"
            >
              <option value="">전체 수량</option>
              <option value="5000">5,000t 이상</option>
              <option value="10000">10,000t 이상</option>
            </select>
            <select
              value={sort}
              onChange={(e) =>
                updateFilter('sort', e.target.value === '최신순' ? '' : e.target.value)
              }
              aria-label="정렬"
            >
              <option>최신순</option>
              <option>낮은 가격순</option>
              <option>많은 수량순</option>
            </select>
          </div>
        </div>
        <div className={styles.resultInfo}>
          <span>
            <SlidersHorizontal size={12} /> 검색 결과 <strong>{filtered.length}</strong>건
          </span>
          <span>
            <Filter size={12} /> KAU · 금전 매매
          </span>
        </div>
        {filtered.length ? (
          <div className={`${styles.tableWrap} u-scroll-x`}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>구분</th>
                  <th>거래 게시물</th>
                  <th>등록 기업</th>
                  <th>수량</th>
                  <th>희망 단가</th>
                  <th>희망 총액</th>
                  <th>등록일</th>
                  <th>
                    <span className="u-sr-only">매물 상세</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}>
                    <td>
                      <Badge tone={item.side === 'SELL' ? 'red' : 'green'}>{item.side === 'SELL' ? '매도' : '매수'}</Badge>
                    </td>
                    <td>
                      <strong>{item.title}</strong>
                      <small>KAU · {item.vintageYear}</small>
                    </td>
                    <td>
                      <span className={styles.companyName}>{item.companyName}</span>
                      {item.companyVerificationStatus  === 'APPROVED' && (
                        <ShieldCheck size={12} color="#609a70" />
                        )}
                    </td>
                    <td>{amount(item.quantity)} t</td>
                    <td>
                      <strong>{won(item.unitPrice)}</strong>
                    </td>
                    <td>{won(item.quantity * item.unitPrice)}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td>
                      <ArrowRight size={14} color="#9ca39d" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="검색 결과가 없습니다" text="검색어나 필터 조건을 조정해 보세요." />
        )}
      </Card>
      <p className={styles.footnote}>
        기업 신원 인증은 배출권 보유 수량의 실시간 인증을 뜻하지 않습니다. 실제 거래 조건은
        협의실에서 확인하세요.
      </p>
    </>
  );
}

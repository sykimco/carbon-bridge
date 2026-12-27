import type { ListingResponse } from '../../features/listings/listingApi';

export const sortOptions = ['최신순', '낮은 가격순', '많은 수량순'] as const;

export type FilterKey = 'side' | 'year' | 'minQuantity' | 'sort' | 'q';

export interface MarketFilterValues {
  side: ListingResponse['side'] | '';
  year: string;
  minQuantity: string;
  sort: string;
  query: string;
}

/** 주소창의 검색 조건을 읽는다. side는 기존 링크와 맞춰 '매도'·'매수'로 저장한다. */
export function readFilters(params: URLSearchParams): MarketFilterValues {
  const side = params.get('side');
  return {
    side: side === '매도' ? 'SELL' : side === '매수' ? 'BUY' : '',
    year: params.get('year') ?? '',
    minQuantity: params.get('minQuantity') ?? '',
    sort: params.get('sort') ?? sortOptions[0],
    query: params.get('q') ?? '',
  };
}

/** 매도·매수 구분을 뺀 나머지 조건을 적용하고 정렬한다. */
export function filterListings(
  listings: ListingResponse[],
  { year, minQuantity, sort, query }: MarketFilterValues,
): ListingResponse[] {
  const search = query.trim().toLowerCase();
  return listings
    .filter(
      (item) =>
        (!year || String(item.vintageYear) === year) &&
        (!minQuantity || item.quantity >= Number(minQuantity)) &&
        `${item.title} ${item.companyName} ${item.vintageYear}`.toLowerCase().includes(search),
    )
    .sort((left, right) =>
      sort === '낮은 가격순'
        ? left.unitPrice - right.unitPrice
        : sort === '많은 수량순'
          ? right.quantity - left.quantity
          : right.id - left.id,
    );
}

export function productCode(vintageYear: number | string): string {
  return `KAU${String(vintageYear).slice(-2)}`;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { AdminListing } from '../../features/admin/adminListingApi';
import { useAdminListings } from '../../features/admin/adminListingQueries';
import { amount, won } from '../../shared/mockData';
import { productCode } from '../market/marketFilters';
import { formatDate } from '../support/supportFormat';

import { AdminList, type AdminListTab } from './components/AdminList';
import { listingState } from './listingState';

import styles from './components/AdminList.module.css';

const tabs: AdminListTab<AdminListing>[] = [
  { key: 'ALL', label: '전체', matches: () => true },
  { key: 'OPEN', label: '모집 중', matches: (item) => listingState(item) === '모집 중' },
  { key: 'CLOSED', label: '모집 종료', matches: (item) => listingState(item) === '모집 종료' },
  { key: 'HIDDEN', label: '비공개', matches: (item) => listingState(item) === '비공개' },
];

const stateClass = { '모집 중': styles.green, '모집 종료': undefined, 비공개: styles.red };

export function AdminListingsPage() {
  const { data: listings, isPending, isError } = useAdminListings();
  const [query, setQuery] = useState('');

  if (isPending) return <p>게시물을 불러오는 중...</p>;
  if (isError) return <p role="alert">게시물을 불러오지 못했습니다.</p>;

  return (
    <AdminList
      title="게시물 관리"
      items={listings}
      tabs={tabs}
      query={query}
      onQuery={setQuery}
      searchLabel="제목, 기업명"
      textOf={(item) => `${item.title} ${item.companyName}`}
    >
      {(visible) => (
        <table className={`u-table ${styles.table}`}>
          <thead>
            <tr>
              <th scope="col">게시물</th>
              <th scope="col">기업</th>
              <th scope="col">구분</th>
              <th scope="col" className={styles.number}>
                수량(t)
              </th>
              <th scope="col" className={styles.number}>
                단가(원)
              </th>
              <th scope="col">상태</th>
              <th scope="col">등록일</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => {
              const side = (
                <b className={item.side === 'SELL' ? 'u-sell' : 'u-buy'}>
                  {item.side === 'SELL' ? '매도' : '매수'}
                </b>
              );
              const state = listingState(item);
              const stateText = <b className={stateClass[state]}>{state}</b>;
              return (
                <tr key={item.id}>
                  <th scope="row">
                    <Link className="u-row-link" to={`/admin/listings/${item.id}`}>
                      {item.title}
                    </Link>
                    <small className={styles.desktop}>{productCode(item.vintageYear)}</small>
                    <small className={styles.mobile}>
                      {side} · {amount(item.quantity)} t · {won(item.unitPrice)}
                    </small>
                    <small className={styles.mobile}>
                      {stateText} · {item.companyName} · {formatDate(item.createdAt)}
                    </small>
                  </th>
                  <td>{item.companyName}</td>
                  <td>{side}</td>
                  <td className={styles.number}>{amount(item.quantity)}</td>
                  <td className={styles.number}>{amount(item.unitPrice)}</td>
                  <td>{stateText}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </AdminList>
  );
}

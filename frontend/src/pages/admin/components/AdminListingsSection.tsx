import { useState } from 'react';
import { useAdminListings } from '../../../features/admin/adminListingQueries';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { amount, won } from '../../../shared/mockData';

import styles from './AdminListingsSection.module.css';

type StatusFilter = 'ALL' | 'OPEN' | 'CLOSED';
type VisibilityFilter = 'ALL' | 'PUBLIC' | 'HIDDEN';

export function AdminListingsSection() {
  const navigate = useNavigate();
  const listingsQuery = useAdminListings();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [visibility, setVisibility] = useState<VisibilityFilter>('ALL');

  if (listingsQuery.isPending) return <p>게시물을 불러오는 중...</p>;
  if (listingsQuery.isError) {
    return <p role="alert">게시물을 불러오지 못했습니다.</p>;
  }

  const listings = listingsQuery.data;
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = listings.filter(
    (item) =>
      (status === 'ALL' || item.status === status) &&
      (visibility === 'ALL' || item.visibility === visibility) &&
      `${item.title} ${item.companyName} ${item.id} ${item.vintageYear}`
        .toLocaleLowerCase()
        .includes(normalizedQuery),
  );

  return (
    <Card>
      <CardHeader
        title="전체 거래 게시물"
        subtitle={`전체 ${listings.length}건 · 검색 결과 ${filtered.length}건`}
      />
      <div className={styles.filters}>
        <label className={styles.search}>
          <Search size={14} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="제목, 기업명, 게시물 번호 검색"
            aria-label="게시물 검색"
          />
        </label>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as StatusFilter)}
          aria-label="모집 상태 필터"
        >
          <option value="전체">모든 모집 상태</option>
          <option value="모집 중">모집 중</option>
          <option value="모집 종료">모집 종료</option>
        </select>
        <select
          value={visibility}
          onChange={(event) => setVisibility(event.target.value as VisibilityFilter)}
          aria-label="공개 상태 필터"
        >
          <option value="전체">모든 공개 상태</option>
          <option value="공개">공개</option>
          <option value="비공개">비공개</option>
        </select>
      </div>
      {filtered.length ? (
        <div className={`${styles.tableWrap} u-scroll-x`}>
          <table>
            <thead>
              <tr>
                <th>게시물</th>
                <th>등록 기업</th>
                <th>구분</th>
                <th>수량 / 단가</th>
                <th>모집 상태</th>
                <th>공개 상태</th>
                <th>등록일</th>
                <th>
                  <span className="u-sr-only">상세</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className={styles.listingRow}
                  role="link"
                  tabIndex={0}
                  aria-label={`${item.title} 상세 보기`}
                  onClick={() => navigate(`/admin/listings/${item.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') navigate(`/admin/listings/${item.id}`);
                  }}
                >
                  <td>
                    <span className={styles.title}>
                      <strong>{item.title}</strong>
                      <small>
                        #{item.id} · KAU {item.vintageYear}
                      </small>
                    </span>
                  </td>
                  <td>{item.companyName}</td>
                  <td>{item.side}</td>
                  <td>
                    {amount(item.quantity)}t / {won(item.unitPrice)}
                  </td>
                  <td>
                    <Badge tone={item.status === 'OPEN' ? 'green' : 'neutral'}>
                      {item.status}
                    </Badge>
                  </td>
                  <td>
                    <Badge tone={item.visibility ==='HIDDEN' ? 'red' : 'neutral'}>
                      {item.visibility ?? '공개'}
                    </Badge>
                  </td>
                  <td>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td>
                    <ArrowRight className={styles.openIcon} size={14} aria-hidden="true" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="게시물이 없습니다" text="검색어나 필터 조건을 조정해 보세요." />
      )}
    </Card>
  );
}

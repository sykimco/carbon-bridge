import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { amount, won } from '../../../shared/mockData';
import type { Listing, ListingStatus, ListingVisibility } from '../../../shared/types';

import styles from './AdminListingsSection.module.css';

interface Props {
  listings: Listing[];
}

type StatusFilter = '전체' | ListingStatus;
type VisibilityFilter = '전체' | ListingVisibility;

export function AdminListingsSection({ listings }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('전체');
  const [visibility, setVisibility] = useState<VisibilityFilter>('전체');
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = listings.filter(
    (item) =>
      (status === '전체' || item.status === status) &&
      (visibility === '전체' || (item.visibility ?? '공개') === visibility) &&
      `${item.title} ${item.company} ${item.id} ${item.vintage}`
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
                <tr key={item.id}>
                  <td>
                    <button
                      className={styles.titleButton}
                      onClick={() => navigate(`/admin/listings/${item.id}`)}
                    >
                      <strong>{item.title}</strong>
                      <small>
                        #{item.id} · KAU {item.vintage}
                      </small>
                    </button>
                  </td>
                  <td>{item.company}</td>
                  <td>{item.side}</td>
                  <td>
                    {amount(item.quantity)}t / {won(item.price)}
                  </td>
                  <td>
                    <Badge tone={item.status === '모집 중' ? 'green' : 'neutral'}>
                      {item.status}
                    </Badge>
                  </td>
                  <td>
                    <Badge tone={item.visibility === '비공개' ? 'red' : 'neutral'}>
                      {item.visibility ?? '공개'}
                    </Badge>
                  </td>
                  <td>{item.date}</td>
                  <td>
                    <button
                      className={styles.openButton}
                      onClick={() => navigate(`/admin/listings/${item.id}`)}
                      aria-label={`${item.title} 상세 보기`}
                    >
                      <ArrowRight size={14} />
                    </button>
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

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import type { AdminCompany } from '../../features/admin/adminCompanyApi';
import { useAdminCompanies } from '../../features/admin/adminCompanyQueries';
import { formatBusinessNumber } from '../../shared/businessNumber';
import { formatDate } from '../support/supportFormat';

import { AllocationListDialog } from './components/AllocationListDialog';
import { CompanyReviewPanel } from './components/CompanyReviewPanel';
import { accountLabel, verificationLabel } from './companyLabels';

import styles from './AdminCompaniesPage.module.css';

const tabs = [
  { key: '', label: '전체' },
  { key: 'PENDING', label: '승인 대기' },
  { key: 'APPROVED', label: '승인' },
  { key: 'REJECTED', label: '반려' },
] as const;

export function AdminCompaniesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: companies = [], isPending, isError } = useAdminCompanies();
  const [query, setQuery] = useState('');
  /** 할당 명단 창에 넣을 검색어. null이면 닫혀 있다. */
  const [listSearch, setListSearch] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const clicked = useRef(false);

  const tab = tabs.find((item) => item.key === searchParams.get('status')) ?? tabs[0];
  const selectedId = Number(searchParams.get('id'));

  // 좁은 화면에서는 상세가 목록 아래에 있어, 기업을 누르면 상세가 보이게 옮긴다.
  useEffect(() => {
    if (clicked.current) panelRef.current?.scrollIntoView({ block: 'nearest' });
    clicked.current = false;
  }, [selectedId]);

  if (isPending) return <p>기업 목록을 불러오는 중...</p>;
  if (isError) return <p role="alert">기업 목록을 불러오지 못했습니다.</p>;

  const search = query.trim().toLowerCase();
  const matched = companies.filter((company) =>
    `${company.companyName} ${company.businessNumber} ${formatBusinessNumber(company.businessNumber)}`
      .toLowerCase()
      .includes(search),
  );
  const inTab = (key: string) =>
    matched.filter((company) => !key || company.verificationStatus === key);
  const visible = inTab(tab.key);
  const selected = companies.find((company) => company.id === selectedId) ?? visible[0];

  const update = (next: { status?: string; id?: number }) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        for (const [key, value] of Object.entries(next)) {
          if (value) params.set(key, String(value));
          else params.delete(key);
        }
        return params;
      },
      { replace: true },
    );
  const select = (company: AdminCompany) => {
    clicked.current = true;
    update({ id: company.id });
  };

  return (
    <div className="u-page">
      <header className="u-page-heading">
        <h1 className="u-page-title">기업 관리</h1>
        <Button variant="secondary" className={styles.openList} onClick={() => setListSearch('')}>
          할당 명단
        </Button>
      </header>
      <div className="u-columns">
        <section className={styles.card} aria-label="기업 목록">
          <div className="u-list-bar">
            <div className="u-tabs" role="group" aria-label="기업 인증">
              {tabs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={item === tab}
                  onClick={() => update({ status: item.key, id: undefined })}
                >
                  {item.label} {inTab(item.key).length}
                </button>
              ))}
            </div>
            <input
              className="u-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="기업명, 사업자번호 검색"
              aria-label="기업 검색"
            />
          </div>
          {visible.length > 0 ? (
            <table className={`u-table ${styles.table}`}>
              <thead>
                <tr>
                  <th scope="col">기업</th>
                  <th scope="col">가입일</th>
                  <th scope="col">기업 인증</th>
                  <th scope="col">계정</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((company) => (
                  <tr
                    key={company.id}
                    className={company.id === selected?.id ? styles.current : undefined}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        className="u-row-link"
                        aria-pressed={company.id === selected?.id}
                        onClick={() => select(company)}
                      >
                        {company.companyName}
                      </button>
                      <small>{formatBusinessNumber(company.businessNumber)}</small>
                    </th>
                    <td>{formatDate(company.createdAt)}</td>
                    <td className={styles[company.verificationStatus]}>
                      {verificationLabel[company.verificationStatus]}
                    </td>
                    <td>{accountLabel[company.accountStatus]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="u-empty">조건에 맞는 기업이 없습니다.</p>
          )}
        </section>

        {selected && (
          <div ref={panelRef}>
            <CompanyReviewPanel
              key={selected.id}
              company={selected}
              // 승인 후 탭에서 빠져도 처리한 기업을 계속 보여준다.
              onDecide={() => update({ id: selected.id })}
              onSearchList={() => setListSearch(selected.companyName)}
            />
          </div>
        )}
      </div>

      {listSearch !== null && (
        <AllocationListDialog initialName={listSearch} onClose={() => setListSearch(null)} />
      )}
    </div>
  );
}

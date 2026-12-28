import { useEffect, useRef, useState } from 'react';

import { Dialog } from '../../../components/ui/Dialog';
import { useAllocationList } from '../../../features/admin/allocationListQueries';
import { useDebouncedValue } from '../../../shared/useDebouncedValue';

import styles from './AllocationListDialog.module.css';

/** 할당 명단에서 기업을 찾아보는 창. initialName이 있으면 그 이름을 검색한 채로 연다. */
export function AllocationListDialog({
  initialName,
  onClose,
}: {
  initialName: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const searchRef = useRef<HTMLInputElement>(null);
  const { data: companies, isError } = useAllocationList(useDebouncedValue(name.trim()));

  // 창이 열리면 첫 버튼인 닫기로 초점이 가므로 검색칸으로 옮긴다.
  useEffect(() => searchRef.current?.select(), []);

  const result = () => {
    if (isError) return <p role="alert">할당 명단을 불러오지 못했습니다.</p>;
    if (!companies) return <p>불러오는 중...</p>;
    if (companies.length === 0) return <p className="u-empty">명단에 없는 이름입니다.</p>;
    return (
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="검색 결과">
        <table className={`u-table ${styles.table}`}>
          <thead>
            <tr>
              <th scope="col">기업</th>
              <th scope="col">업종</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((company) => (
              <tr key={company.id}>
                <th scope="row">{company.companyName}</th>
                <td>{company.industry}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <Dialog title="할당 명단" viewer onClose={onClose}>
      <input
        ref={searchRef}
        className={`u-search ${styles.search}`}
        type="search"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="기업명 검색"
        aria-label="기업명 검색"
      />
      <strong className={styles.count} role="status">
        {companies ? `${companies.length}곳` : ''}
      </strong>
      <div className={styles.result}>{result()}</div>
      <p className="u-footnote">4차 계획기간 사전할당 명단에서 찾습니다.</p>
    </Dialog>
  );
}

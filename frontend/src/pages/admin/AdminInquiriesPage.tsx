import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { Inquiry } from '../../features/inquiries/inquiryApi';
import { useAdminInquiries } from '../../features/inquiries/inquiryQueries';
import { formatDate, statusLabel } from '../support/supportFormat';

import { AdminList, type AdminListTab } from './components/AdminList';

import styles from './components/AdminList.module.css';

const tabs: AdminListTab<Inquiry>[] = (['PENDING', 'ANSWERED'] as const).map((status) => ({
  key: status,
  label: statusLabel[status],
  matches: (item) => item.status === status,
}));

export function AdminInquiriesPage() {
  const { data: inquiries, isPending, isError } = useAdminInquiries();
  const [query, setQuery] = useState('');

  if (isPending) return <p>문의를 불러오는 중...</p>;
  if (isError) return <p role="alert">문의를 불러오지 못했습니다.</p>;

  return (
    <AdminList
      title="문의 관리"
      items={inquiries}
      tabs={tabs}
      query={query}
      onQuery={setQuery}
      searchLabel="제목, 기업명"
      textOf={(item) => `${item.title} ${item.companyName}`}
    >
      {(visible) => (
        <table className={`u-table ${styles.table} ${styles.wideTitle}`}>
          <thead>
            <tr>
              <th scope="col">제목</th>
              <th scope="col">기업</th>
              <th scope="col">유형</th>
              <th scope="col">문의일</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.id}>
                <th scope="row">
                  <Link className="u-row-link" to={`/admin/inquiries/${item.id}`}>
                    {item.title}
                  </Link>
                  <small className={styles.mobile}>
                    {item.companyName} · {item.category} · {formatDate(item.createdAt)}
                  </small>
                </th>
                <td>{item.companyName}</td>
                <td>{item.category}</td>
                <td>{formatDate(item.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </AdminList>
  );
}

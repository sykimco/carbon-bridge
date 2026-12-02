import { ArrowRight, Building2 } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useAdminCompanies, useAdminCompany } from '../../../features/admin/adminCompanyQueries';
import type { AdminCompany } from '../../../features/admin/adminCompanyApi';

import styles from './AdminSections.module.css';

const accountLabel: Record<AdminCompany['accountStatus'], string> = {
  ACTIVE: '정상 이용',
  SUSPENDED: '일시 이용정지',
  BANNED: '영구 이용제한',
};

interface Props {
  selectedCompany: number | null;
  setSelectedCompany: (id: number) => void;
}

export function AdminCompaniesSection({ selectedCompany, setSelectedCompany }: Props) {
  const companiesQuery = useAdminCompanies();
  const detailQuery = useAdminCompany(selectedCompany);
  const companies = companiesQuery.data ?? [];
  const selected = detailQuery.data;

  return (
    <div className={styles.dashboardGrid}>
      <Card>
        <CardHeader title="전체 기업" subtitle={`${companies.length}개 기업`} />
        {companiesQuery.isPending ? <p>기업 목록을 불러오는 중...</p> :
          companiesQuery.isError ? <p role="alert">기업 목록을 불러오지 못했습니다.</p> :
          <div className={`${styles.tableWrap} u-scroll-x`}>
            <table>
              <thead>
                <tr>
                  <th>기업명</th>
                  <th>사업자등록번호</th>
                  <th>가입일</th>
                  <th>계정 상태</th>
                  <th><span className="u-sr-only">기업 상세</span></th>
                </tr>
              </thead>
              <tbody>
                {companies.map((item) => (
                  <tr key={item.id} onClick={() => setSelectedCompany(item.id)}>
                    <td><strong>{item.companyName}</strong></td>
                    <td>{item.businessNumber}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                    <td>
                      <Badge tone={item.accountStatus === 'ACTIVE' ? 'green' : item.accountStatus === 'SUSPENDED' ? 'amber' : 'red'}>
                        {accountLabel[item.accountStatus]}
                      </Badge>
                    </td>
                    <td><ArrowRight size={12} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
      </Card>
      <Card>
        <CardHeader title="기업 상세" />
        {selectedCompany === null ? (
          <EmptyState title="기업을 선택하세요" text="왼쪽 목록에서 기업을 선택하면 상세 정보가 표시됩니다." />
        ) : detailQuery.isPending ? (
          <p>기업 상세를 불러오는 중...</p>
        ) : detailQuery.isError || !selected ? (
          <p role="alert">기업 상세를 불러오지 못했습니다.</p>
        ) : (
          <div className={styles.selected}>
            <Building2 size={20} />
            <strong>{selected.companyName}</strong>
            <p>사업자등록번호 {selected.businessNumber}</p>
            <p>가입일 {new Date(selected.createdAt).toLocaleDateString('ko-KR')}</p>
            <p>계정 상태 {accountLabel[selected.accountStatus]}</p>
            <p>등록 매물 {selected.listingCount}건</p>
            <p>진행 중인 협의 {selected.activeNegotiationCount}건</p>
            <p>접수된 신고 {selected.receivedReportCount}건</p>
          </div>
        )}
      </Card>
    </div>
  );
}

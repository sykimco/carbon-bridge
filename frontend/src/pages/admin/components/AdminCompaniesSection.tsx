import { ArrowRight, Building2, CircleCheck } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { companies } from '../adminData';

import styles from './AdminSections.module.css';

interface Props {
  approved: number[];
  setApproved: (ids: number[]) => void;
  selectedCompany: number | null;
  setSelectedCompany: (id: number) => void;
}

export function AdminCompaniesSection({
  approved,
  setApproved,
  selectedCompany,
  setSelectedCompany,
}: Props) {
  const selected = companies.find((item) => item.id === selectedCompany);
  return (
    <div className={styles.dashboardGrid}>
      <Card>
        <CardHeader title="전체 기업" subtitle={`${companies.length}개 기업`} />
        <div className={`${styles.tableWrap} u-scroll-x`}>
          <table>
            <thead>
              <tr>
                <th>기업명</th>
                <th>사업자등록번호</th>
                <th>가입일</th>
                <th>인증 상태</th>
                <th>
                  <span className="u-sr-only">기업 상세</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {companies.map((item) => (
                <tr key={item.id} onClick={() => setSelectedCompany(item.id)}>
                  <td>
                    <strong>{item.name}</strong>
                  </td>
                  <td>{item.number}</td>
                  <td>{item.date}</td>
                  <td>
                    <Badge
                      tone={
                        item.status === '승인 완료' || approved.includes(item.id)
                          ? 'green'
                          : 'amber'
                      }
                    >
                      {approved.includes(item.id) ? '승인 완료' : item.status}
                    </Badge>
                  </td>
                  <td>
                    <ArrowRight size={12} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardHeader title="기업 상세·인증 심사" />
        {selected ? (
          <div className={styles.selected}>
            <Building2 size={20} />
            <strong>{selected.name}</strong>
            <p>사업자등록번호 {selected.number}</p>
            <p>가입일 {selected.date}</p>
            <Badge
              tone={
                selected.status === '승인 완료' || approved.includes(selected.id)
                  ? 'green'
                  : 'amber'
              }
            >
              {approved.includes(selected.id) ? '승인 완료' : selected.status}
            </Badge>
            {selected.status === '심사 대기' && !approved.includes(selected.id) && (
              <Button onClick={() => setApproved([...approved, selected.id])}>
                <CircleCheck size={12} /> 데모 승인
              </Button>
            )}
          </div>
        ) : (
          <EmptyState
            title="기업을 선택하세요"
            text="왼쪽 목록에서 기업을 선택하면 상세 정보가 표시됩니다."
          />
        )}
      </Card>
    </div>
  );
}

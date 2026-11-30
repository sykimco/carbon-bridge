import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { Field } from '../../components/ui/Field';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './CompanyPage.module.css';
import { useMyCompany } from '../../features/company/companyQueries';
export function CompanyPage() {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState(
    () => localStorage.getItem('cb-contact') || '02-1234-5678',
  );
  const [manager, setManager] = useState(() => localStorage.getItem('cb-manager') || '김민준');
  const {data : company, isPending,isError} = useMyCompany();

  if(isPending) return <p>기업 정보를 불러오는 중..</p>;
  if(isError) return <p role="alert">기업 정보를 불러오지 못했습니다.</p>;

  const verification = {
    PENDING: { label: '확인 전', tone: 'neutral' },
    APPROVED: { label: '인증 완료', tone: 'green' },
    REJECTED: { label: '인증 반려', tone: 'red' },
  } as const;

  const status = verification[company.verificationStatus];
  const save = () => {
    localStorage.setItem('cb-contact', contact);
    localStorage.setItem('cb-manager', manager);
    setEditing(false);
  };
  return (
    <>
      <PageHeading
        eyebrow="COMPANY"
        title="기업 정보"
        description="기업과 거래 담당자 정보를 확인하세요."
        action={
          <Button variant="secondary" onClick={() => (editing ? save() : setEditing(true))}>
            {editing ? '변경 저장' : '정보 수정'}
          </Button>
        }
      />
      <div className={styles.grid}>
        <Card>
          <CardHeader
            title="기업 기본 정보"
            action={
              <Badge tone={status.tone}>
                <ShieldCheck size={11} /> {status.label}
              </Badge>
            }
          />
          <div className={styles.facts}>
            <div>
              <span>기업명</span>
              <strong>{company.companyName}</strong>
            </div>
            <div>
              <span>사업자등록번호</span>
              <strong>{company.businessRegistrationNumber}</strong>
            </div>
            <div>
              <span>대표자명</span>
              <strong>{company.representativeName ?? '미등록'}</strong>
            </div>
            <div>
              <span>기업 주소</span>
              <strong>{company.address ?? '미등록'}</strong>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="거래 담당자" />
          <div className={styles.manager}>
            {editing ? (
              <>
                <Field label="담당자명">
                  <input value={manager} onChange={(e) => setManager(e.target.value)} />
                </Field>
                <Field label="연락처">
                  <input value={contact} onChange={(e) => setContact(e.target.value)} />
                </Field>
              </>
            ) : (
              <>
                <div>
                  <span>담당자</span>
                  <strong>{company.managerName ?? '미등록'}</strong>
                </div>
                <div>
                  <span>연락처</span>
                  <strong>{company.managerPhone ?? '미등록'}</strong>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="인증 및 증빙" />
        <div className={styles.verificationLink}>
          <div>
            <ShieldCheck size={18} />
            <span>
              <strong>기업 신원 인증 완료</strong>
              <small>기업 신원과 거래 자격 확인 상태를 관리합니다.</small>
            </span>
          </div>
          <Button variant="secondary" onClick={() => navigate('/company/verification')}>
            인증 관리 보기
          </Button>
        </div>
      </Card>
    </>
  );
}

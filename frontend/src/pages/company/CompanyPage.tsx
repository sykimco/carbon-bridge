import { Link } from 'react-router-dom';

import { useMyCompany } from '../../features/company/companyQueries';

import { ManagerPanel } from './components/ManagerPanel';

import styles from './CompanyPage.module.css';

const verification = {
  PENDING: { label: '신원 인증 전', className: styles.pending },
  APPROVED: { label: '신원 인증 완료', className: styles.approved },
  REJECTED: { label: '신원 인증 반려', className: styles.rejected },
} as const;

const businessNumber = (value: string) => value.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');

export function CompanyPage() {
  const { data: company, isPending, isError } = useMyCompany();

  if (isPending) return <p>기업 정보를 불러오는 중...</p>;
  if (isError) return <p role="alert">기업 정보를 불러오지 못했습니다.</p>;

  const status = verification[company.verificationStatus];
  const facts = [
    ['사업자등록번호', businessNumber(company.businessRegistrationNumber)],
    ['대표자', company.representativeName],
    ['주소', company.address],
    ['로그인 이메일', company.loginEmail],
  ];

  return (
    <div className={styles.page}>
      <h1>기업 정보</h1>
      <div className={styles.columns}>
        <section className={styles.card} aria-label="우리 기업">
          <header className={styles.company}>
            <span className={styles.initial} aria-hidden="true">
              {company.companyName.charAt(0)}
            </span>
            <div>
              <strong>{company.companyName}</strong>
              <span className={status.className}>{status.label}</span>
            </div>
          </header>
          <dl className={styles.facts}>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={value ? undefined : styles.empty}>{value || '미등록'}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.note}>
            위 정보를 바꾸려면 <Link to="/support/inquiries/new">고객지원</Link>에 문의해 주세요.
          </p>
        </section>

        <ManagerPanel name={company.managerName} phone={company.managerPhone} />
      </div>
    </div>
  );
}

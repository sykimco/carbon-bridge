import { Link } from 'react-router-dom';

import { useMyCompany } from '../../features/company/companyQueries';
import { formatBusinessNumber } from '../../shared/businessNumber';

import { CompanyHeading } from './components/CompanyHeading';
import { ManagerPanel } from './components/ManagerPanel';

import styles from './CompanyPage.module.css';

export function CompanyPage() {
  const { data: company, isPending, isError } = useMyCompany();

  if (isPending) return <p>기업 정보를 불러오는 중...</p>;
  if (isError) return <p role="alert">기업 정보를 불러오지 못했습니다.</p>;

  const facts = [
    ['사업자등록번호', formatBusinessNumber(company.businessRegistrationNumber)],
    ['대표자', company.representativeName],
    ['주소', company.address],
    ['로그인 이메일', company.loginEmail],
  ];

  return (
    <div className="u-page">
      <h1 className="u-page-title">기업 정보</h1>
      <div className="u-columns">
        <section className="u-box" aria-label="우리 기업">
          <CompanyHeading company={company} />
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

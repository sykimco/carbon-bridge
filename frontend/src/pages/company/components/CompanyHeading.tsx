import { useState } from 'react';

import { VerifiedMark } from '../../../components/ui/VerifiedMark';
import type { CompanyProfile } from '../../../features/company/companyApi';
import { verificationView } from '../verificationView';

import { VerificationRequestForm } from './VerificationRequestForm';

import styles from '../CompanyPage.module.css';

/** 기업명과 인증 상태. 신청할 수 있으면 그 자리에서 신청 칸을 연다. */
export function CompanyHeading({ company }: { company: CompanyProfile }) {
  const [requesting, setRequesting] = useState(false);
  const status = company.verificationStatus;
  const { label, note, requestLabel } = verificationView(company);

  return (
    <>
      <header className={styles.company}>
        <span className={styles.initial} aria-hidden="true">
          {company.companyName.charAt(0)}
        </span>
        <div>
          <strong>
            {company.companyName}
            {status === 'APPROVED' && <VerifiedMark />}
          </strong>
          <span className={styles[status]} role="status">
            {label}
          </span>
        </div>
        {requestLabel && !requesting && (
          <button type="button" className={styles.request} onClick={() => setRequesting(true)}>
            {requestLabel}
          </button>
        )}
      </header>
      {requesting ? (
        <VerificationRequestForm onClose={() => setRequesting(false)} />
      ) : (
        <p className={styles.verification}>{note}</p>
      )}
    </>
  );
}

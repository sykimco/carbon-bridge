import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import type { AdminCompany, VerificationDecision } from '../../../features/admin/adminCompanyApi';
import {
  useAdminCompany,
  useDecideVerification,
} from '../../../features/admin/adminCompanyQueries';
import { formatBusinessNumber } from '../../../shared/businessNumber';
import { formatPhoneNumber } from '../../../shared/phoneNumber';
import { formatDate } from '../../support/supportFormat';
import { accountLabel, verificationLabel } from '../companyLabels';

import styles from '../AdminCompaniesPage.module.css';

const dialog = {
  APPROVED: {
    title: '이 기업을 승인할까요?',
    text: '매물에 신원 인증 표시가 붙습니다.',
    button: '승인',
  },
  REJECTED: {
    title: '이 기업을 반려할까요?',
    text: '기업 정보에 신원 인증 반려로 표시됩니다.',
    button: '반려',
  },
} as const;

export function CompanyReviewPanel({
  company,
  onDecide,
}: {
  company: AdminCompany;
  onDecide: () => void;
}) {
  const detailQuery = useAdminCompany(company.id);
  const decide = useDecideVerification();
  const [asking, setAsking] = useState<VerificationDecision | null>(null);

  // 담당자 정보만 상세에서 온다. 나머지는 목록에 있는 값을 바로 보여준다.
  const fromDetail = (value?: string | null) =>
    detailQuery.isPending
      ? '불러오는 중'
      : detailQuery.isError
        ? '불러오지 못함'
        : value || '미등록';
  const facts = [
    ['사업자등록번호', formatBusinessNumber(company.businessNumber)],
    ['담당자', fromDetail(detailQuery.data?.managerName)],
    ['연락처', fromDetail(formatPhoneNumber(detailQuery.data?.managerPhone ?? ''))],
    ['이메일', fromDetail(detailQuery.data?.loginEmail)],
    ['가입일', formatDate(company.createdAt)],
    ['계정', accountLabel[company.accountStatus]],
    ['등록 매물', `${company.listingCount}건`],
    ['진행 중인 협의', `${company.activeNegotiationCount}건`],
    ['받은 신고', `${company.receivedReportCount}건`],
  ];

  const ask = (decision: VerificationDecision) => {
    decide.reset();
    setAsking(decision);
  };

  return (
    <section className={`u-box ${styles.panel}`} aria-label="기업 상세">
      <header className={styles.panelHeading}>
        <h2>{company.companyName}</h2>
        <span className={styles[company.verificationStatus]}>
          {verificationLabel[company.verificationStatus]}
        </span>
      </header>
      <dl className={styles.facts}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.decision}>
        {company.verificationStatus !== 'REJECTED' && (
          <button type="button" onClick={() => ask('REJECTED')}>
            반려
          </button>
        )}
        {company.verificationStatus !== 'APPROVED' && (
          <button type="button" className={styles.approve} onClick={() => ask('APPROVED')}>
            승인
          </button>
        )}
      </div>

      {asking && (
        <Dialog title={dialog[asking].title} onClose={() => setAsking(null)}>
          <p>
            {company.companyName} · {formatBusinessNumber(company.businessNumber)}
          </p>
          <p>{dialog[asking].text}</p>
          {decide.isError && <p role="alert">저장하지 못했습니다. 다시 시도해 주세요.</p>}
          <DialogActions>
            <Button variant="secondary" onClick={() => setAsking(null)}>
              취소
            </Button>
            <Button
              className={asking === 'REJECTED' ? styles.reject : undefined}
              disabled={decide.isPending}
              onClick={() => {
                onDecide();
                decide.mutate(
                  { id: company.id, decision: asking },
                  { onSuccess: () => setAsking(null) },
                );
              }}
            >
              {decide.isPending ? '저장 중' : dialog[asking].button}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </section>
  );
}

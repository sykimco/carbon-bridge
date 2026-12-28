import { useState, type ReactNode } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import {
  verificationDocumentUrl,
  type AdminCompany,
  type VerificationDecision,
} from '../../../features/admin/adminCompanyApi';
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
    text: '기업명 옆에 인증 마크가 붙습니다. 제출한 서류는 삭제됩니다.',
    button: '승인',
  },
  REJECTED: {
    title: '이 기업을 반려할까요?',
    text: '기업 정보에 인증 반려로 표시되고, 기업이 다시 신청할 수 있습니다. 제출한 서류는 삭제됩니다.',
    button: '반려',
  },
} as const;

export function CompanyReviewPanel({
  company,
  onDecide,
  onSearchList,
}: {
  company: AdminCompany;
  onDecide: () => void;
  onSearchList: () => void;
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
  const match = detailQuery.data?.allocationMatch;
  const documentName = detailQuery.data?.documentName;
  const documentLink = documentName && (
    <a href={verificationDocumentUrl(company.id)} target="_blank" rel="noreferrer">
      {documentName}
    </a>
  );
  const facts: [string, ReactNode][] = [
    [
      '할당 명단',
      match || !detailQuery.data ? (
        fromDetail(match && `${match.companyName} · ${match.industry}`)
      ) : (
        <>
          같은 이름 없음
          <button type="button" className={styles.searchList} onClick={onSearchList}>
            명단에서 찾기
          </button>
        </>
      ),
    ],
    ...(company.verificationStatus === 'PENDING'
      ? [['제출 서류', documentLink || fromDetail('없음')] as [string, ReactNode]]
      : []),
    ...(company.verificationRequestedAt
      ? [['인증 신청일', formatDate(company.verificationRequestedAt)] as [string, ReactNode]]
      : []),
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
      {company.verificationStatus !== 'NONE' && (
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
      )}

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

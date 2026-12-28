import type { CompanyProfile } from '../../features/company/companyApi';
import type { VerificationStatus } from '../../features/company/verificationStatus';

interface VerificationView {
  label: string;
  note: string;
  /** 신청할 수 있는 상태에서만 있다. */
  requestLabel?: string;
}

const onDate = (value: string | null) =>
  value
    ? `${new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}에 `
    : '';

/** 인증 상태마다 기업 정보에 보여줄 문구 */
export function verificationView(company: CompanyProfile): VerificationView {
  const views: Record<VerificationStatus, VerificationView> = {
    NONE: {
      label: '인증 전',
      note: '배출권 할당 대상임을 확인받으면 기업명 옆에 인증 마크가 붙습니다.',
      requestLabel: '인증 신청',
    },
    PENDING: {
      label: '인증 확인 중',
      note: `${onDate(company.verificationRequestedAt)}신청했습니다. 관리자가 서류를 확인하고 있습니다.`,
    },
    APPROVED: {
      label: '인증된 기업',
      note: `${onDate(company.verifiedAt)}배출권 할당 대상 기업으로 확인했습니다.`,
    },
    REJECTED: {
      label: '인증 반려',
      note: '제출한 서류로 할당 대상인지 확인하지 못했습니다.',
      requestLabel: '다시 신청',
    },
  };
  return views[company.verificationStatus];
}

import type { AdminCompany } from '../../features/admin/adminCompanyApi';

export const verificationLabel: Record<AdminCompany['verificationStatus'], string> = {
  NONE: '신청 전',
  PENDING: '승인 대기',
  APPROVED: '승인',
  REJECTED: '반려',
};

export const accountLabel: Record<AdminCompany['accountStatus'], string> = {
  ACTIVE: '정상',
  SUSPENDED: '일시 정지',
  BANNED: '영구 정지',
};

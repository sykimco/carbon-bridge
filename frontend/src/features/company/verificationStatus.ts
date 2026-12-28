/** 배출권 할당 대상 기업인지 관리자가 확인한 상태. NONE은 아직 신청하지 않은 기업이다. */
export type VerificationStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';

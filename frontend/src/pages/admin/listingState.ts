import type { AdminListing } from '../../features/admin/adminListingApi';

/** 모집이 끝난 매물은 공개 여부와 관계없이 마켓에 안 보이므로 모집 종료를 먼저 본다. */
export function listingState({ status, visibility }: Pick<AdminListing, 'status' | 'visibility'>) {
  if (status === 'CLOSED') return '모집 종료';
  return visibility === 'HIDDEN' ? '비공개' : '모집 중';
}

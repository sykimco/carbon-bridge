import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import type { ListingResponse } from '../../../features/listings/listingApi';
import { useDeleteListing } from '../../../features/listings/listingQueries';
import type { ListingNegotiations } from '../useListingNegotiations';

import styles from './DeleteListingDialog.module.css';

interface DeleteListingDialogProps {
  listing: ListingResponse;
  negotiations?: ListingNegotiations;
  onClose: () => void;
  /** 삭제한 뒤 할 일. 없으면 창만 닫는다. */
  onDeleted?: () => void;
}

export function DeleteListingDialog({
  listing,
  negotiations,
  onClose,
  onDeleted = onClose,
}: DeleteListingDialogProps) {
  const deleteMutation = useDeleteListing();
  const ongoing = [
    negotiations?.requests.length && `새 요청 ${negotiations.requests.length}건`,
    negotiations?.active.length && `진행 중인 협의 ${negotiations.active.length}건`,
  ].filter(Boolean);

  return (
    <Dialog title="이 매물을 삭제할까요?" onClose={onClose}>
      <p>{listing.title}</p>
      {ongoing.length > 0 && (
        <p className={styles.warning}>이 매물에 {ongoing.join(', ')}이 있습니다</p>
      )}
      {deleteMutation.isError && <p role="alert">삭제하지 못했습니다. 다시 시도해 주세요.</p>}
      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          취소
        </Button>
        <Button
          className={styles.confirm}
          disabled={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(listing.id, { onSuccess: onDeleted })}
        >
          {deleteMutation.isPending ? '삭제 중...' : '삭제'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

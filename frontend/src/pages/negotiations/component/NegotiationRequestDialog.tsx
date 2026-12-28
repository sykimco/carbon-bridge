import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import type { NegotiationSummary } from '../../../features/negotiations/negotiationApi';
import {
  useAcceptNegotiation,
  useCancelNegotiation,
  useRejectNegotiation,
} from '../../../features/negotiations/negotiationQueries';
import { productCode } from '../../market/marketFilters';

import styles from './NegotiationRequestDialog.module.css';

interface NegotiationRequestDialogProps {
  request: NegotiationSummary;
  onClose: () => void;
}

/** 받은 요청은 수락·거절하고, 보낸 요청은 취소한다. */
export function NegotiationRequestDialog({ request, onClose }: NegotiationRequestDialogProps) {
  const accept = useAcceptNegotiation();
  const reject = useRejectNegotiation();
  const cancel = useCancelNegotiation();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const { id, counterpartyCompanyName, vintageYear, listingTitle, requester } = request;
  const pending = accept.isPending || reject.isPending || cancel.isPending;
  const failed = accept.isError || reject.isError || cancel.isError;
  const target = (
    <p>
      <strong>{counterpartyCompanyName}</strong> {productCode(vintageYear)} · {listingTitle}
    </p>
  );
  const error = failed && (
    <p role="alert">처리하지 못했습니다. 이미 처리된 요청일 수 있으니 목록을 확인해 주세요.</p>
  );
  const closeButton = (
    <Button className={styles.close} variant="ghost" onClick={onClose}>
      닫기
    </Button>
  );

  if (requester) {
    return (
      <Dialog title="협의 요청 취소" onClose={onClose}>
        {target}
        <p className={styles.help}>상대가 수락하기 전이라 취소할 수 있습니다.</p>
        {error}
        <DialogActions>
          {closeButton}
          <Button
            className={styles.danger}
            disabled={pending}
            onClick={() => cancel.mutate(id, { onSuccess: onClose })}
          >
            요청 취소
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog title={rejecting ? '협의 요청 거절' : '협의 요청에 답하기'} onClose={onClose}>
      {target}
      <p className={styles.help}>
        {rejecting
          ? '거절하면 협의방이 열리지 않고 이력에만 남습니다.'
          : '수락하면 협의방이 열리고 조건을 주고받을 수 있습니다.'}
      </p>
      {rejecting && (
        <label className={styles.reason}>
          거절 사유 (선택)
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={500}
            placeholder="상대 기업에 전달됩니다"
          />
        </label>
      )}
      {error}
      <DialogActions>
        {closeButton}
        {rejecting ? (
          <Button
            className={styles.danger}
            disabled={pending}
            onClick={() => reject.mutate({ id, reason }, { onSuccess: onClose })}
          >
            거절하기
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                accept.reset();
                setRejecting(true);
              }}
            >
              거절
            </Button>
            <Button disabled={pending} onClick={() => accept.mutate(id, { onSuccess: onClose })}>
              수락
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

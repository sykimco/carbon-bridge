import { useEffect } from 'react';
import { FileCheck2, Info } from 'lucide-react';
import styles from './ProposalConfirmModal.module.css';

interface Props {
  quantity: number;
  unitPrice: string;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ProposalConfirmModal({
  quantity,
  unitPrice,
  pending,
  error,
  onCancel,
  onConfirm,
}: Props) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !pending) onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, pending]);

  return (
    <div className={styles.backdrop} role="presentation">
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="proposal-confirm-title"
      >
        <FileCheck2 size={25} />
        <h2 id="proposal-confirm-title">
          거래 조건을 제안하시겠습니까?
        </h2>
        <p>아래 조건을 상대 기업에 전달합니다.</p>

        <div className={styles.values}>
          <div>
            <span>제안 수량</span>
            <strong>{quantity.toLocaleString('ko-KR')} t</strong>
          </div>
          <div>
            <span>제안 단가</span>
            <strong>
              {Number(unitPrice).toLocaleString('ko-KR')} 원/t
            </strong>
          </div>
        </div>

        <div className={styles.total}>
          <span>예상 거래금액</span>
          <strong>
            {(quantity * Number(unitPrice)).toLocaleString('ko-KR')}원
          </strong>
        </div>

        <p className={styles.notice}>
          <Info size={16} />
          상대방의 최신 제안과 수량·단가가 같아도
          양측이 동의해야 조건 합의가 기록됩니다.
        </p>
        {error && <p className={styles.error} role="alert">{error}</p>}

        <div className={styles.actions}>
          <button type="button" disabled={pending} onClick={onCancel}>
            취소
          </button>
          <button type="button" disabled={pending} onClick={onConfirm}>
            {pending ? '전송 중...' : '제안 확정'}
          </button>
        </div>
      </div>
    </div>
  );
}

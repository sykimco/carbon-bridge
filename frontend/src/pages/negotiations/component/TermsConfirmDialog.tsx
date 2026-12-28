import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import { amount, won } from '../../../shared/mockData';

import styles from './TermsConfirmDialog.module.css';

interface TermsListProps {
  quantity: number;
  unitPrice: number;
}

export function TermsList({ quantity, unitPrice }: TermsListProps) {
  return (
    <dl className={styles.terms}>
      <div>
        <dt>수량</dt>
        <dd>{amount(quantity)} t</dd>
      </div>
      <div>
        <dt>단가</dt>
        <dd>{won(unitPrice)}</dd>
      </div>
      <div>
        <dt>총액</dt>
        <dd>{won(quantity * unitPrice)}</dd>
      </div>
    </dl>
  );
}

interface TermsConfirmDialogProps extends TermsListProps {
  title: string;
  confirmLabel: string;
  pending: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function TermsConfirmDialog({
  title,
  confirmLabel,
  quantity,
  unitPrice,
  pending,
  error,
  onCancel,
  onConfirm,
}: TermsConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onCancel}>
      <TermsList quantity={quantity} unitPrice={unitPrice} />
      {error && <p role="alert">{error}</p>}
      <DialogActions>
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          취소
        </Button>
        <Button disabled={pending} onClick={onConfirm}>
          {pending ? '처리 중...' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import { submitModerationAppeal } from '../../../features/moderation/moderationAppealApi';
import styles from './ModerationAppealDialog.module.css';

interface ModerationAppealDialogProps {
  restrictionId: number;
  onClose: () => void;
  onSubmitted: (appealId: number) => void;
}

function appealErrorMessage(error: unknown) {
  if (isAxiosError<{ detail?: string }>(error)) {
    if (error.response?.status === 409) return '이 제재에는 이미 이의제기가 접수됐습니다.';
    if (error.response?.data?.detail) return error.response.data.detail;
  }
  return '이의제기를 접수하지 못했습니다.';
}

export function ModerationAppealDialog({
  restrictionId,
  onClose,
  onSubmitted,
}: ModerationAppealDialogProps) {
  const [reason, setReason] = useState('');
  const appeal = useMutation({
    mutationFn: (text: string) => submitModerationAppeal(restrictionId, text),
    onSuccess: (receipt) => onSubmitted(receipt.id),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = reason.trim();
    if (!text || appeal.isPending) return;
    appeal.mutate(text);
  }

  return (
    <Dialog title="이의제기" onClose={onClose}>
      <form onSubmit={submit}>
        <label className={styles.field}>
          이의제기 사유
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={5}
            maxLength={2000}
            required
            disabled={appeal.isPending}
            placeholder="판정이 잘못됐다고 생각하는 이유를 적어 주세요."
          />
        </label>

        {appeal.isError && (
          <p role="alert">{appealErrorMessage(appeal.error)}</p>
        )}

        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={appeal.isPending}>
            취소
          </Button>
          <Button type="submit" disabled={appeal.isPending || !reason.trim()}>
            {appeal.isPending ? '접수 중…' : '이의제기 제출'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

import { useId, useRef, useState } from 'react';
import { isAxiosError } from 'axios';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import type {
  AdminAppeal,
  AppealReviewRequest,
  CorrectedViolationType,
} from '../../../features/moderation/adminAppealApi';
import { useReviewAppeal } from '../../../features/moderation/adminAppealQueries';
import { violationText } from '../../../features/reports/reportLabels';

import detail from '../AdminDetail.module.css';
import styles from './AppealReviewPanel.module.css';

type Action = AppealReviewRequest['action'];

const actions: { action: Action; label: string; title: string; text: string }[] = [
  {
    action: 'uphold',
    label: '판정 유지',
    title: '판정을 유지할까요?',
    text: '점수와 이용 제한을 그대로 둡니다.',
  },
  {
    action: 'change',
    label: '유형 변경',
    title: '위반 유형을 바꿀까요?',
    text: '바꾼 유형에 맞게 점수와 이용 제한을 다시 계산합니다.',
  },
  {
    action: 'overturn',
    label: '판정 취소',
    title: '판정을 취소할까요?',
    text: '부과한 점수와 이용 제한을 취소합니다.',
  },
];

const correctableTypes: CorrectedViolationType[] = [
  'ADVERTISING_SPAM',
  'INSULT',
  'SERIOUS_THREAT',
  'COMPANY_IMPERSONATION',
  'TRADE_FRAUD',
];

const errorText = (error: unknown) =>
  (isAxiosError<{ detail?: string }>(error) && error.response?.data?.detail) ||
  '저장하지 못했습니다. 다시 시도해 주세요.';

/** 재심 사유를 적고 결정을 고른다. 되돌릴 수 없어서 한 번 더 묻는다. */
export function AppealDecisionForm({
  appeal,
  onReviewed,
}: {
  appeal: AdminAppeal;
  onReviewed: () => void;
}) {
  const review = useReviewAppeal();
  const [note, setNote] = useState('');
  const [noNote, setNoNote] = useState(false);
  const [asking, setAsking] = useState<(typeof actions)[number] | null>(null);
  const [correctedType, setCorrectedType] = useState<CorrectedViolationType | ''>('');
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();

  const ask = (choice: (typeof actions)[number]) => {
    if (!note.trim()) {
      setNoNote(true);
      noteRef.current?.focus();
      return;
    }
    review.reset();
    setAsking(choice);
  };

  const request = (action: Action): AppealReviewRequest | null => {
    if (action !== 'change') return { action, note: note.trim() };
    return correctedType ? { action, note: note.trim(), correctedType } : null;
  };
  const ready = asking && request(asking.action);

  return (
    <div className={styles.section}>
      <label className={`${detail.field} ${styles.note}`}>
        <span>재심 사유</span>
        <textarea
          ref={noteRef}
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setNoNote(false);
          }}
          aria-invalid={noNote}
          aria-describedby={noNote ? errorId : undefined}
        />
        {noNote && (
          <small id={errorId} className="u-field-error">
            재심 사유를 입력해 주세요.
          </small>
        )}
      </label>
      <div className={styles.actions}>
        {actions.map((choice) => (
          <button key={choice.action} type="button" onClick={() => ask(choice)}>
            {choice.label}
          </button>
        ))}
      </div>

      {asking && (
        <Dialog title={asking.title} onClose={() => setAsking(null)}>
          <p>{asking.text}</p>
          {asking.action === 'change' && (
            <label className={styles.type}>
              <span>바꿀 위반 유형</span>
              <select
                value={correctedType}
                onChange={(event) => setCorrectedType(event.target.value as CorrectedViolationType)}
              >
                <option value="" disabled>
                  골라 주세요
                </option>
                {correctableTypes
                  .filter((type) => type !== appeal.violationType)
                  .map((type) => (
                    <option key={type} value={type}>
                      {violationText[type]}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {review.isError && <p role="alert">{errorText(review.error)}</p>}
          <DialogActions>
            <Button variant="secondary" onClick={() => setAsking(null)}>
              닫기
            </Button>
            <Button
              disabled={!ready || review.isPending}
              onClick={() => {
                if (!ready) return;
                onReviewed();
                review.mutate(
                  { id: appeal.id, request: ready },
                  { onSuccess: () => setAsking(null) },
                );
              }}
            >
              {review.isPending ? '저장 중' : asking.label}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </div>
  );
}

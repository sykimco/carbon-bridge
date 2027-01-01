import { isAxiosError } from 'axios';

import { Button } from '../../../components/ui/Button';
import { Dialog, DialogActions } from '../../../components/ui/Dialog';
import type { AdminReport } from '../../../features/reports/reportApi';
import { useCancelAiDecision } from '../../../features/reports/reportQueries';
import { reportResult } from '../reportResult';

const errorText = (error: unknown) =>
  (isAxiosError<{ detail?: string }>(error) && error.response?.data?.detail) ||
  '취소하지 못했습니다. 다시 시도해 주세요.';

/** AI 판정을 취소하면 신고가 관리자 검토로 넘어가고 이 창도 함께 사라진다. */
export function CancelAiDecisionDialog({
  report,
  onClose,
}: {
  report: AdminReport;
  onClose: () => void;
}) {
  const cancel = useCancelAiDecision();
  const { points, restriction } = reportResult(report);

  return (
    <Dialog title="AI 판정을 취소할까요?" onClose={onClose}>
      <p>
        {points > 0 && `부과한 ${points}점${restriction ? '과 이용 제한' : ''}을 취소합니다. `}
        취소한 뒤에는 관리자가 직접 처리해야 합니다.
      </p>
      {cancel.isError && <p role="alert">{errorText(cancel.error)}</p>}
      <DialogActions>
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
        <Button disabled={cancel.isPending} onClick={() => cancel.mutate(report.id)}>
          {cancel.isPending ? '저장 중' : '판정 취소'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

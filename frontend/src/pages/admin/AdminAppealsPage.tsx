import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { Button } from '../../components/ui/Button';
import {
  getAdminAppeals,
  reviewAdminAppeal,
  type AdminAppeal,
  type AppealReviewRequest,
} from '../../features/moderation/adminAppealApi';
import { violationText } from '../../features/reports/reportLabels';
import { AdminList, type AdminListTab } from './components/AdminList';
import detail from './AdminDetail.module.css';
import styles from './AdminAppealsPage.module.css';

const appealKey = ['admin', 'moderation', 'appeals'] as const;

const tabs: AdminListTab<AdminAppeal>[] = [
  { key: 'PENDING', label: '검토 대기', matches: (item) => item.status === 'PENDING' },
  { key: 'RESOLVED', label: '처리 완료', matches: (item) => item.status === 'RESOLVED' },
];

const actions = [
  ['uphold', '판정 유지'],
  ['change', '판정 변경'],
  ['overturn', '판정 취소'],
] as const;

const resultLabels = {
  UPHELD: '판정 유지',
  CHANGED: '판정 변경',
  OVERTURNED: '판정 취소',
};

const correctedTypes = [
  'ADVERTISING_SPAM',
  'INSULT',
  'SERIOUS_THREAT',
  'COMPANY_IMPERSONATION',
  'TRADE_FRAUD',
] as const;

function formatUtcDate(value: string) {
  const timestamp = /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`;
  return new Date(timestamp).toLocaleString('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function reviewErrorMessage(error: unknown) {
  if (isAxiosError<{ detail?: string }>(error) && error.response?.data?.detail) {
    return error.response.data.detail;
  }
  return '재심 결과를 저장하지 못했습니다.';
}

function AppealReviewForm({ appeal }: { appeal: AdminAppeal }) {
  const queryClient = useQueryClient();
  const [action, setAction] = useState<AppealReviewRequest['action']>('uphold');
  const [correctedType, setCorrectedType] = useState('');
  const [note, setNote] = useState('');

  const review = useMutation({
    mutationFn: (request: AppealReviewRequest) => reviewAdminAppeal(appeal.id, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: appealKey }),
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        void queryClient.invalidateQueries({ queryKey: appealKey });
      }
    },
  });

  const selectedType = correctedTypes.find(
    (type) => type === correctedType && type !== appeal.violationType,
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = note.trim();
    if (!text || review.isPending || review.isSuccess) return;

    if (action === 'change') {
      if (!selectedType) return;
      review.mutate({ action, note: text, correctedType: selectedType });
    } else {
      review.mutate({ action, note: text });
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset className={styles.form} disabled={review.isPending || review.isSuccess}>
        <legend>재심 결정</legend>
        <div className={styles.actions}>
          {actions.map(([option, label]) => (
            <label key={option}>
              <input
                type="radio"
                name={`appeal-action-${appeal.id}`}
                checked={action === option}
                onChange={() => setAction(option)}
              />
              {label}
            </label>
          ))}
        </div>

        {action === 'change' && (
          <label className={detail.field}>
            <span>정정할 위반 유형</span>
            <select
              value={correctedType}
              onChange={(event) => setCorrectedType(event.target.value)}
              required
            >
              <option value="">위반 유형 선택</option>
              {correctedTypes
                .filter((type) => type !== appeal.violationType)
                .map((type) => (
                  <option key={type} value={type}>{violationText[type]}</option>
                ))}
            </select>
          </label>
        )}

        <label className={detail.field}>
          <span>재심 사유</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={2000}
            rows={4}
            required
          />
        </label>

        <Button
          type="submit"
          className={detail.primary}
          disabled={!note.trim() || (action === 'change' && !selectedType)}
        >
          {review.isPending ? '저장 중…' : '재심 결과 저장'}
        </Button>
      </fieldset>

      {review.isError && <p role="alert" className="u-field-error">{reviewErrorMessage(review.error)}</p>}
    </form>
  );
}

export function AdminAppealsPage() {
  const { data: appeals, isPending, isError } = useQuery({
    queryKey: appealKey,
    queryFn: getAdminAppeals,
  });
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (isPending) return <p>이의제기를 불러오는 중…</p>;
  if (isError) return <p role="alert">이의제기 목록을 불러오지 못했습니다.</p>;

  const selected = appeals.find((item) => item.id === selectedId);

  return (
    <>
      <AdminList
        title="이의제기 관리"
        items={appeals}
        tabs={tabs}
        query={query}
        onQuery={setQuery}
        searchLabel="기업명, 이의제기 사유"
        textOf={(item) => `${item.companyName} ${item.reason}`}
      >
        {(visible) => (
          <table className="u-table">
            <thead>
              <tr>
                <th scope="col">접수 번호</th>
                <th scope="col">기업</th>
                <th scope="col">위반 유형</th>
                <th scope="col">상태</th>
                <th scope="col">접수 시각</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <th scope="row">
                    <Button type="button" variant="ghost" onClick={() => setSelectedId(item.id)}>
                      #{item.id} 상세
                    </Button>
                  </th>
                  <td>{item.companyName}</td>
                  <td>{violationText[item.violationType]}</td>
                  <td>{item.decision ? resultLabels[item.decision] : '검토 대기'}</td>
                  <td>{formatUtcDate(item.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </AdminList>

      {selected && (
        <section className={`u-box ${detail.card} ${detail.panel}`} aria-label="이의제기 상세">
          <h2>이의제기 #{selected.id}</h2>
          <p>{selected.companyName} · 제재 #{selected.restrictionId}</p>
          <p>{violationText[selected.violationType]} · {selected.points}점</p>
          <p>제재 종료 기록 {formatUtcDate(selected.endsAt)}</p>
          <h3>신청 사유</h3>
          <p className={styles.reason}>{selected.reason}</p>

          {selected.status === 'PENDING' ? (
            <AppealReviewForm key={selected.id} appeal={selected} />
          ) : (
            <>
              <h3>{selected.decision && resultLabels[selected.decision]}</h3>
              <p className={styles.reason}>{selected.reviewNote}</p>
              {selected.reviewedAt && <p>{formatUtcDate(selected.reviewedAt)} 처리</p>}
            </>
          )}
        </section>
      )}
    </>
  );
}

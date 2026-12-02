import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  useAdminReport,
  useAdminReports,
  useResolveReport,
} from '../../../features/reports/reportQueries';
import type { ReportDecision } from '../../../features/reports/reportApi';

import tableStyles from './AdminSections.module.css';
import styles from './AdminReportsSection.module.css';

type Tab = 'pending' | 'history';

const decisions: {
  value: ReportDecision;
  title: string;
  description: string;
}[] = [
  {
    value: 'DISMISSED',
    title: '기각',
    description: '신고 내용이 위반 사항에 해당하지 않음',
  },
  {
    value: 'WARNING',
    title: '경고',
    description: '위반 사실이 확인되어 경고 조치',
  },
  {
    value: 'SUSPENDED',
    title: '계정정지',
    description: '중대한 위반으로 계정 이용 정지',
  },
];

export function AdminReportsSection() {
  const reportsQuery = useAdminReports();
  const [tab, setTab] = useState<Tab>('pending');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const detailQuery = useAdminReport(selectedId);
  const resolveReport = useResolveReport();

  const [decision, setDecision] = useState<ReportDecision | null>(null);
  const [memo, setMemo] = useState('');
  const [submitError, setSubmitError] = useState('');

  const reports = reportsQuery.data ?? [];
  const visibleReports = reports.filter((report) =>
    tab === 'pending'
      ? report.status !== 'RESOLVED'
      : report.status === 'RESOLVED',
  );
  const selected = detailQuery.data;

  function closeDetail() {
    setSelectedId(null);
    setDecision(null);
    setMemo('');
    setSubmitError('');
  }

  async function submitResolution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !decision || !memo.trim() || resolveReport.isPending) {
      return;
    }

    setSubmitError('');
    try {
      await resolveReport.mutateAsync({
        id: selected.id,
        request: { decision, memo: memo.trim() },
      });
      closeDetail();
      setTab('history');
    } catch {
      setSubmitError('처리에 실패했습니다. 내용을 확인하고 다시 시도해 주세요.');
    }
  }

  if (selectedId !== null) {
    return (
      <div className={styles.stack}>
        <Button variant="secondary" onClick={closeDetail}>
          <ArrowLeft size={14} /> 신고 목록으로
        </Button>

        {detailQuery.isPending && <p>신고 상세를 불러오는 중...</p>}
        {detailQuery.isError && (
          <p role="alert">신고 상세를 불러오지 못했습니다.</p>
        )}

        {selected && (
          <>
            <Card>
              <CardHeader
                title={`신고 #${selected.id}`}
                subtitle={`접수일 ${new Date(selected.createdAt).toLocaleString('ko-KR')}`}
                action={
                  <Badge tone={selected.status === 'RESOLVED' ? 'green' : 'amber'}>
                    {selected.status === 'PENDING' ? '검토대기' : selected.status === 'REVIEWING' ? '검토중' : '처리완료'}
                  </Badge>
                }
              />
              <dl className={styles.facts}>
                <div>
                  <dt>신고기업</dt>
                  <dd>{selected.reporterCompanyName}</dd>
                </div>
                <div>
                  <dt>신고대상 기업</dt>
                  <dd>{selected.targetCompanyName}</dd>
                </div>
                <div>
                  <dt>협의방 ID</dt>
                  <dd>#{selected.roomId}</dd>
                </div>
                <div>
                  <dt>신고사유</dt>
                  <dd>{selected.reason}</dd>
                </div>
              </dl>
              <div className={styles.description}>
                <strong>신고내용</strong>
                <p>{selected.description}</p>
              </div>
            </Card>

            <Card>
              <CardHeader title="협의방 대화 내역" />
              <div className={styles.messages}>
                {selected.messages.length ? (
                  selected.messages.map((message) => (
                    <div className={styles.message} key={message.id}>
                      <div>
                        <strong>{message.senderCompanyName}</strong>
                        <time>
                          {new Date(message.createdAt).toLocaleString('ko-KR')}
                        </time>
                      </div>
                      <p>{message.content}</p>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="대화 내역이 없습니다"
                    text="이 협의방에 저장된 메시지가 없습니다."
                  />
                )}
              </div>
            </Card>

            {selected.status !== 'RESOLVED' ? (
              <Card>
                <CardHeader title="처리 결정" />
                <form className={styles.resolution} onSubmit={submitResolution}>
                  <div className={styles.decisions}>
                    {decisions.map((item) => (
                      <label key={item.value}>
                        <input
                          type="radio"
                          name="decision"
                          value={item.value}
                          checked={decision === item.value}
                          onChange={() => setDecision(item.value)}
                        />
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.description}</small>
                        </span>
                      </label>
                    ))}
                  </div>

                  <label className={styles.memo}>
                    <strong>처리 메모 *</strong>
                    <textarea
                      value={memo}
                      onChange={(event) => setMemo(event.target.value)}
                      placeholder="판단 근거와 조치 내용을 기록하세요."
                      rows={5}
                      required
                    />
                  </label>

                  {submitError && <p role="alert">{submitError}</p>}
                  <div className={styles.actions}>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={closeDetail}
                    >
                      취소
                    </Button>
                    <Button
                      type="submit"
                      disabled={!decision || !memo.trim() || resolveReport.isPending}
                    >
                      {resolveReport.isPending ? '처리 중...' : '처리완료'}
                    </Button>
                  </div>
                </form>
              </Card>
            ) : (
              <Card>
                <CardHeader title="처리 결과" />
                <div className={styles.description}>
                  <strong>
                    {selected.decision === 'BANNED'
                      ? '영구이용제한'
                      : decisions.find((item) => item.value === selected.decision)?.title ?? '처리완료'}
                  </strong>
                  <p>{selected.resolutionMemo}</p>
                  {selected.resolvedAt && (
                    <small>
                      {new Date(selected.resolvedAt).toLocaleString('ko-KR')}
                    </small>
                  )}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader
        title="신고 관리"
        subtitle={`미처리 ${reports.filter((item) => item.status !== 'RESOLVED').length}건`}
      />

      <div className={styles.tabs} role="tablist" aria-label="신고 상태">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pending'}
          className={tab === 'pending' ? styles.active : ''}
          onClick={() => setTab('pending')}
        >
          신고 목록
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={tab === 'history' ? styles.active : ''}
          onClick={() => setTab('history')}
        >
          처리 이력
        </button>
      </div>

      {reportsQuery.isPending ? (
        <p className={styles.messageText}>신고 목록을 불러오는 중...</p>
      ) : reportsQuery.isError ? (
        <p className={styles.messageText} role="alert">
          신고 목록을 불러오지 못했습니다.
        </p>
      ) : visibleReports.length ? (
        <div className={`${tableStyles.tableWrap} u-scroll-x`}>
          <table>
            <thead>
              <tr>
                <th>신고번호</th>
                <th>신고대상 기업</th>
                <th>신고사유</th>
                <th>협의방 ID</th>
                <th>접수일</th>
                <th>상태</th>
                <th><span className="u-sr-only">신고 상세</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleReports.map((report) => (
                <tr
                  key={report.id}
                  onClick={() => setSelectedId(report.id)}
                >
                  <td>#{report.id}</td>
                  <td><strong>{report.targetCompanyName}</strong></td>
                  <td>{report.reason}</td>
                  <td>#{report.roomId}</td>
                  <td>{new Date(report.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td>
                    <Badge tone={report.status === 'RESOLVED' ? 'green' : 'amber'}>
                      {report.status === 'PENDING' ? '검토대기' : report.status === 'REVIEWING' ? '검토중' : '처리완료'}
                    </Badge>
                  </td>
                  <td><ArrowRight size={12} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={tab === 'pending' ? '검토 대기 신고가 없습니다' : '처리 이력이 없습니다'}
          text={tab === 'pending'
            ? '신고가 접수되면 이곳에 표시됩니다.'
            : '처리된 신고가 이곳에 기록됩니다.'}
        />
      )}
    </Card>
  );
}

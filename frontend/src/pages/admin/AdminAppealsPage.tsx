import { useSearchParams } from 'react-router-dom';

import { useAdminAppeals } from '../../features/moderation/adminAppealQueries';
import { violationText } from '../../features/reports/reportLabels';
import { formatUtcDate } from '../../shared/utcTime';

import { appealResultLabel, judgeLabel } from './appealLabels';
import { AppealReviewPanel } from './components/AppealReviewPanel';
import { ReportSectionHeading } from './components/ReportSectionHeading';

import styles from './AdminAppealsPage.module.css';

const tabs = [
  { key: 'PENDING', label: '검토 대기' },
  { key: 'RESOLVED', label: '처리 완료' },
] as const;

export function AdminAppealsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: appeals, isPending, isError } = useAdminAppeals();

  if (isPending) return <p>이의제기를 불러오는 중...</p>;
  if (isError) return <p role="alert">이의제기를 불러오지 못했습니다.</p>;

  const tab = tabs.find((item) => item.key === searchParams.get('status')) ?? tabs[0];
  const inTab = (key: string) => appeals.filter((appeal) => appeal.status === key);
  const visible = inTab(tab.key);
  // 처리해서 탭에서 빠진 이의제기도 결과를 볼 수 있게 계속 보여준다.
  const selected =
    appeals.find((appeal) => appeal.id === Number(searchParams.get('id'))) ?? visible[0];

  return (
    <div className="u-page">
      <ReportSectionHeading />
      <div className="u-columns">
        <section className={styles.list} aria-label="이의제기 목록">
          <div className="u-list-bar">
            <div className="u-tabs" role="group" aria-label="상태">
              {tabs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={item === tab}
                  onClick={() => setSearchParams({ status: item.key }, { replace: true })}
                >
                  {item.label} {inTab(item.key).length}
                </button>
              ))}
            </div>
          </div>
          {visible.length > 0 ? (
            <table className={`u-table ${styles.table}`}>
              <thead>
                <tr>
                  <th scope="col">기업</th>
                  <th scope="col">위반 유형</th>
                  <th scope="col">처음 판정</th>
                  {tab.key === 'RESOLVED' && <th scope="col">결과</th>}
                  <th scope="col">접수일</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((appeal) => (
                  <tr
                    key={appeal.id}
                    className={appeal.id === selected?.id ? styles.current : undefined}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        className="u-row-link"
                        aria-pressed={appeal.id === selected?.id}
                        onClick={() =>
                          setSearchParams(
                            { status: tab.key, id: String(appeal.id) },
                            { replace: true },
                          )
                        }
                      >
                        {appeal.companyName}
                      </button>
                    </th>
                    <td className={styles.violation}>{violationText[appeal.violationType]}</td>
                    <td>{judgeLabel(appeal)}</td>
                    {tab.key === 'RESOLVED' && (
                      <td>{appeal.decision && appealResultLabel[appeal.decision]}</td>
                    )}
                    <td>{formatUtcDate(appeal.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="u-empty">해당하는 이의제기가 없습니다.</p>
          )}
        </section>

        {selected && (
          <AppealReviewPanel
            key={selected.id}
            appeal={selected}
            onReviewed={() =>
              setSearchParams({ status: tab.key, id: String(selected.id) }, { replace: true })
            }
          />
        )}
      </div>
    </div>
  );
}

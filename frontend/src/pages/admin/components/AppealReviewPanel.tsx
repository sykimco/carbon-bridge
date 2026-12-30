import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import type { AdminAppeal } from '../../../features/moderation/adminAppealApi';
import { violationText } from '../../../features/reports/reportLabels';
import { formatUtcDate } from '../../../shared/utcTime';
import { appealResultLabel, judgeLabel, restrictionLabel } from '../appealLabels';

import { Facts } from './AdminDetail';
import { AppealDecisionForm } from './AppealDecisionForm';
import { AppealEvidence } from './AppealEvidence';

import detail from '../AdminDetail.module.css';
import styles from './AppealReviewPanel.module.css';

/** 이의제기 한 건의 제재 내용, 기업의 사유, 근거와 재심 */
export function AppealReviewPanel({
  appeal,
  onReviewed,
}: {
  appeal: AdminAppeal;
  onReviewed: () => void;
}) {
  return (
    <section className={`u-box ${styles.panel}`} aria-label="이의제기 상세">
      <header>
        <h2>{appeal.companyName}</h2>
        <p>{restrictionLabel[appeal.restrictionType]}에 이의제기</p>
      </header>
      <div className={styles.facts}>
        <Facts
          rows={[
            [
              '위반 유형',
              <span className={detail.danger}>{violationText[appeal.violationType]}</span>,
            ],
            ['부과 점수', `${appeal.points}점`],
            ['제한 종료', formatUtcDate(appeal.endsAt, true)],
            ['접수일', formatUtcDate(appeal.submittedAt)],
            ['처음 판정', judgeLabel(appeal)],
            ...(appeal.reportId === null
              ? []
              : [
                  [
                    '원래 신고',
                    <Link to={`/admin/reports/${appeal.reportId}`}>신고 보기</Link>,
                  ] as [string, ReactNode],
                ]),
          ]}
        />
      </div>
      <div className={styles.section}>
        <h3>기업이 적은 사유</h3>
        <p>{appeal.reason}</p>
      </div>
      {appeal.reportId !== null && (
        <AppealEvidence reportId={appeal.reportId} violationType={appeal.violationType} />
      )}
      {appeal.decision ? (
        <div className={styles.section}>
          <h3>{appealResultLabel[appeal.decision]}</h3>
          <p>{appeal.reviewNote}</p>
          {appeal.reviewedAt && (
            <p className={detail.note}>{formatUtcDate(appeal.reviewedAt)} 처리</p>
          )}
        </div>
      ) : (
        <AppealDecisionForm appeal={appeal} onReviewed={onReviewed} />
      )}
    </section>
  );
}

import { ReportChatAvatar, ReportChatTail } from '../../../assets/svg/admin/ReportChatGraphics';
import type { ReportChatMessage } from '../../../features/reports/reportApi';
import { formatUtcDate, formatUtcTime } from '../../../shared/utcTime';

import detail from '../AdminDetail.module.css';
import styles from './ReportChat.module.css';

/** 신고한 기업이 보던 화면처럼 신고한 쪽을 오른쪽, 신고당한 쪽을 왼쪽에 둔다. */
export function ReportChat({
  messages,
  targetCompanyName,
  evidenceIds,
}: {
  messages: ReportChatMessage[];
  targetCompanyName: string;
  /** AI가 근거로 고른 메시지 */
  evidenceIds: Set<number>;
}) {
  return (
    <section className={`u-box ${detail.card}`} aria-label="대화">
      <h2 className={styles.title}>대화</h2>
      {messages.length > 0 ? (
        <ul className={styles.list} tabIndex={0} aria-label="메시지">
          {messages.map((message, index) => {
            const day = formatUtcDate(message.createdAt);
            const newDay = index === 0 || day !== formatUtcDate(messages[index - 1].createdAt);
            const reported = message.senderCompanyName === targetCompanyName;
            const evidence = evidenceIds.has(message.id);
            return (
              <li key={message.id}>
                {newDay && <p className={styles.day}>{day}</p>}
                <div
                  className={`${styles.message} ${reported ? '' : styles.reporter} ${evidence ? styles.evidence : ''}`}
                >
                  <ReportChatAvatar className={styles.avatar} />
                  <div className={styles.body}>
                    <div className={styles.sender}>
                      <strong>{message.senderCompanyName}</strong>
                      {evidence && <b>근거</b>}
                      <time dateTime={message.createdAt}>{formatUtcTime(message.createdAt)}</time>
                    </div>
                    <div className={styles.bubble}>
                      <ReportChatTail className={styles.tail} />
                      {message.content}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={styles.empty}>저장된 메시지가 없습니다.</p>
      )}
    </section>
  );
}

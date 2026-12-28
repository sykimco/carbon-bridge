import type { ReportChatMessage } from '../../../features/reports/reportApi';
import { formatDate } from '../../support/supportFormat';

import detail from '../AdminDetail.module.css';
import styles from './ReportChat.module.css';

const timeOf = (value: string) =>
  new Date(value).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

/** 신고한 기업이 보던 화면처럼 신고한 쪽을 오른쪽, 신고당한 쪽을 왼쪽에 둔다. */
export function ReportChat({
  messages,
  targetCompanyName,
}: {
  messages: ReportChatMessage[];
  targetCompanyName: string;
}) {
  return (
    <section className={detail.card} aria-label="채팅 내용">
      <h2 className={styles.title}>채팅 내용</h2>
      {messages.length > 0 ? (
        <ul className={styles.list} tabIndex={0} aria-label="메시지">
          {messages.map((message, index) => {
            const day = formatDate(message.createdAt);
            const newDay = index === 0 || day !== formatDate(messages[index - 1].createdAt);
            const reported = message.senderCompanyName === targetCompanyName;
            return (
              <li key={message.id}>
                {newDay && <p className={styles.day}>{day}</p>}
                <div
                  className={`${styles.message} ${reported ? styles.reported : styles.reporter}`}
                >
                  <svg className={styles.avatar} viewBox="0 0 40 40" aria-hidden="true">
                    <circle cx="20" cy="20" r="19.5" />
                    <path d="M13.5 28.5V14h9v14.5M22.5 18.5h5v10M11.5 28.5h17M16.5 17.5h3M16.5 21h3M16.5 24.5h3" />
                  </svg>
                  <div className={styles.body}>
                    <div className={styles.sender}>
                      <strong>{message.senderCompanyName}</strong>
                      <time dateTime={message.createdAt}>{timeOf(message.createdAt)}</time>
                    </div>
                    <div className={styles.bubble}>
                      <svg className={styles.tail} viewBox="0 0 10 14" aria-hidden="true">
                        <path d="M10 0.5L1 5.5L10 13.5" />
                      </svg>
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

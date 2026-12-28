import { ReportChatAvatar, ReportChatTail } from '../../../assets/svg/admin/ReportChatGraphics';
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
    <section className={`u-box ${detail.card}`} aria-label="채팅 내용">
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
                  <ReportChatAvatar className={styles.avatar} />
                  <div className={styles.body}>
                    <div className={styles.sender}>
                      <strong>{message.senderCompanyName}</strong>
                      <time dateTime={message.createdAt}>{timeOf(message.createdAt)}</time>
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

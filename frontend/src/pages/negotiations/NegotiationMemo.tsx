import type { FormEvent } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import type { ChatMessage } from '../../features/chat/chatApi';
import type { ConsentState } from '../../features/negotiations/consentApi';
import styles from './NegotiationMemo.module.css';

interface NegotiationMemoProps {
  messages: ChatMessage[];
  myCompanyId: number;
  otherCompany: string;
  message: string;
  setMessage: (message: string) => void;
  connected: boolean;
  connectionError: boolean;
  messagesError: boolean;
  sendError: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  agreement?: ConsentState;
  consentNotice: boolean;
}

export function NegotiationMemo({
  messages,
  myCompanyId,
  otherCompany,
  message,
  setMessage,
  connected,
  connectionError,
  messagesError,
  sendError,
  onSubmit,
  agreement,
  consentNotice,
}: NegotiationMemoProps) {
  return (
    <section className={styles.memo}>
      <div className={styles.memoHeader}>
        <MessageSquareText size={17} />
        <div>
          <h2>채팅방</h2>
          <span>상대 기업과의 대화 · {otherCompany}</span>
        </div>
      </div>
      <div className={styles.messages} role="log" aria-live="polite">
        {messagesError && <p role="alert">메시지를 불러오지 못했습니다.</p>}
        {messages.map((item) => {
          const mine = item.senderCompanyId === myCompanyId;
          return (
            <div
              className={`${styles.message} ${mine ? styles.myMessage : ''}`}
              key={item.id}
            >
              <div className={styles.messageAuthor}>
                <span>{mine ? '나' : otherCompany.slice(0, 1)}</span>
                <strong>{mine ? '나' : item.senderCompanyName}</strong>
                <small>{new Date(item.createdAt).toLocaleString('ko-KR')}</small>
              </div>
              <p>{item.content}</p>
            </div>
          );
        })}
        {consentNotice && (
          <div className={styles.systemMessage} role="status">
            {otherCompany} 기업이 거래 조건에 동의했습니다.
          </div>
        )}
        {agreement?.agreed && agreement.agreedQuantity != null && agreement.agreedUnitPrice != null && (
          <div className={styles.agreementSummary}>
            <strong>✓ 거래 조건 합의가 완료되었습니다</strong>
            <p>양측 기업의 동의가 확인되어 합의 조건이 기록되었습니다.</p>
            <dl>
              <div><dt>합의 수량</dt><dd>{agreement.agreedQuantity.toLocaleString()} t</dd></div>
              <div><dt>합의 단가</dt><dd>{Number(agreement.agreedUnitPrice).toLocaleString('ko-KR')}원/t</dd></div>
              <div><dt>총 합의 금액</dt><dd>{(agreement.agreedQuantity * Number(agreement.agreedUnitPrice)).toLocaleString('ko-KR')}원</dd></div>
            </dl>
            <small>실제 계약 및 배출권 이전은 별도로 진행됩니다. 채팅은 계속할 수 있습니다.</small>
          </div>
        )}
      </div>
      {connectionError && <p role="alert">채팅 연결에 문제가 있습니다. 재연결 중입니다.</p>}
      {sendError && <p role="alert">{sendError}</p>}
      <form className={styles.chatForm} onSubmit={onSubmit}>
        <div>
          <input
            value={message}
            maxLength={2000}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={connected ? '메시지를 입력하세요...' : '채팅 연결 중...'}
            disabled={!connected}
            aria-label="협의 메시지"
          />
          <button type="submit" disabled={!connected || !message.trim()} aria-label="메시지 전송">
            <Send size={15} />
          </button>
        </div>
        <span>{message.length} / 2000</span>
      </form>
    </section>
  );
}

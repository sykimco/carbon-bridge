import type { FormEvent } from 'react';
import { MessageSquareText, Send } from 'lucide-react';
import type { ChatMessage } from '../../features/chat/chatApi';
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

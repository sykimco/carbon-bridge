import type { FormEvent } from 'react';
import { MessageSquareText, Send } from 'lucide-react';

import type { Negotiation } from '../../shared/types';

import styles from './NegotiationMemo.module.css';

const demoCompany = '탄소브릿지 데모기업';

interface NegotiationMemoProps {
  room: Negotiation;
  currentCompany: string;
  otherCompany: string;
  message: string;
  setMessage: (message: string) => void;
  isActive: boolean;
  onSubmit: (event: FormEvent) => void;
}

export function NegotiationMemo({
  room,
  currentCompany,
  otherCompany,
  message,
  setMessage,
  isActive,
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
      <div className={styles.messages}>
        {room.messages.map((item) =>
          item.author === 'system' ? (
            <div className={styles.systemMessage} key={item.id}>
              {item.text}
              <small>{item.time}</small>
            </div>
          ) : (
            <div
              className={`${styles.message} ${
                (item.author === 'me') === (currentCompany === demoCompany) ? styles.myMessage : ''
              }`}
              key={item.id}
            >
              <div className={styles.messageAuthor}>
                <span>
                  {(item.author === 'me') === (currentCompany === demoCompany)
                    ? '나'
                    : otherCompany.slice(0, 1)}
                </span>
                <strong>
                  {(item.author === 'me') === (currentCompany === demoCompany)
                    ? currentCompany
                    : otherCompany}
                </strong>
                <small>{item.time}</small>
              </div>
              <p>{item.text}</p>
            </div>
          ),
        )}
      </div>
      <form className={styles.chatForm} onSubmit={onSubmit}>
        <div>
          <input
            value={message}
            maxLength={500}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="메시지를 입력하세요..."
            disabled={!isActive}
            aria-label="협의 메시지"
          />
          <button type="submit" disabled={!isActive || !message.trim()} aria-label="메시지 전송">
            <Send size={15} />
          </button>
        </div>
        <span>{message.length} / 500</span>
      </form>
    </section>
  );
}

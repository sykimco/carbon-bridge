import { useState, type FormEvent } from 'react';

import type { ChatMessage } from '../../../features/chat/chatApi';
import type { ConsentState } from '../../../features/negotiations/consentApi';
import type { Proposal } from '../../../features/negotiations/proposalApi';
import { amount, won } from '../../../shared/mockData';

import { ProposalCard, type ProposalAction } from './ProposalCard';
import styles from './ChatPanel.module.css';

const MAX_LENGTH = 2000;

interface ChatPanelProps {
  messages: ChatMessage[];
  proposals: Proposal[];
  consent?: ConsentState;
  /** 상대의 최신 제안 카드에 붙는 버튼 */
  proposalAction?: ProposalAction;
  myCompanyId: number;
  otherCompany: string;
  closed: boolean;
  tradingRestricted: boolean;
  connected: boolean;
  connectionError: boolean;
  messagesError: boolean;
  /** 전송하지 못하면 false를 돌려준다. */
  onSend: (content: string) => boolean;
}

type TimelineItem =
  | { key: string; mine: boolean; createdAt: Date; message: ChatMessage; proposal?: undefined }
  | { key: string; mine: boolean; createdAt: Date; proposal: Proposal; message?: undefined };

/** 메시지와 제안을 시간순으로 합쳐 하나의 대화로 보여준다. */
function toTimeline(messages: ChatMessage[], proposals: Proposal[], myCompanyId: number) {
  const items: TimelineItem[] = [
    ...messages.map((message) => ({
      key: `message-${message.id}`,
      mine: message.senderCompanyId === myCompanyId,
      createdAt: new Date(message.createdAt),
      message,
    })),
    ...proposals.map((proposal) => ({
      key: `proposal-${proposal.id}`,
      mine: proposal.proposerCompanyId === myCompanyId,
      createdAt: new Date(proposal.createdAt),
      proposal,
    })),
  ];
  return items.sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime());
}

function dayLabel(date: Date) {
  return date.toDateString() === new Date().toDateString()
    ? '오늘'
    : date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
}

const timeLabel = (date: Date) =>
  date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

function ConsentNote({ consent, otherCompany }: { consent: ConsentState; otherCompany: string }) {
  if (consent.agreed) {
    return (
      <div className={styles.note}>
        <strong>거래 조건 합의가 완료되었습니다</strong>
        {consent.agreedQuantity !== null && consent.agreedUnitPrice !== null && (
          <span>
            {won(Number(consent.agreedUnitPrice))} · {amount(consent.agreedQuantity)} t · 총{' '}
            {won(consent.agreedQuantity * Number(consent.agreedUnitPrice))}
          </span>
        )}
      </div>
    );
  }
  return (
    <>
      {consent.theirConsent && (
        <div className={styles.note}>{otherCompany}에서 거래 조건에 동의했습니다</div>
      )}
      {consent.myConsent && <div className={styles.note}>내가 거래 조건에 동의했습니다</div>}
    </>
  );
}

export function ChatPanel({
  messages,
  proposals,
  consent,
  proposalAction,
  myCompanyId,
  otherCompany,
  closed,
  tradingRestricted,
  connected,
  connectionError,
  messagesError,
  onSend,
}: ChatPanelProps) {
  const [text, setText] = useState('');
  const [sendError, setSendError] = useState(false);
  const timeline = toTimeline(messages, proposals, myCompanyId);
  const isLatest = ({ id, proposerCompanyId }: Proposal) =>
    proposals.every((item) => item.proposerCompanyId !== proposerCompanyId || item.id <= id);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (tradingRestricted) return;
    const sent = onSend(text);
    setSendError(!sent);
    if (sent) setText('');
  };

  return (
    <section className={styles.panel} aria-label="채팅">
      {/* column-reverse라 새 대화가 오면 스크롤이 맨 아래에 머문다. */}
      <div className={styles.scroller} tabIndex={0} role="log" aria-label="대화 내용">
        <div className={styles.timeline}>
          {!timeline.length && !messagesError && (
            <p className={styles.day}>메시지를 보내거나 거래 조건을 제안해 보세요.</p>
          )}
          {timeline.map(({ key, mine, createdAt, message, proposal }, index) => {
            const previous = timeline[index - 1];
            const newDay = previous?.createdAt.toDateString() !== createdAt.toDateString();
            return (
              <div className={styles.item} key={key}>
                {newDay && <p className={styles.day}>{dayLabel(createdAt)}</p>}
                <div className={`${styles.row} ${mine ? styles.mine : ''}`}>
                  {message ? (
                    <p className={styles.bubble}>
                      <span className="u-sr-only">{mine ? '나' : otherCompany}: </span>
                      {message.content}
                    </p>
                  ) : (
                    <ProposalCard
                      proposal={proposal}
                      owner={mine ? '내' : otherCompany}
                      mine={mine}
                      latest={isLatest(proposal)}
                      action={!mine && isLatest(proposal) ? proposalAction : undefined}
                    />
                  )}
                  <time dateTime={createdAt.toISOString()}>{timeLabel(createdAt)}</time>
                </div>
              </div>
            );
          })}
          {consent && <ConsentNote consent={consent} otherCompany={otherCompany} />}
        </div>
      </div>

      {messagesError && (
        <p className={styles.error} role="alert">
          메시지를 불러오지 못했습니다.
        </p>
      )}
      {connectionError && !connected && !closed && (
        <p className={styles.error} role="alert">
          채팅 연결에 문제가 있습니다. 다시 연결하고 있습니다.
        </p>
      )}
      {sendError && (
        <p className={styles.error} role="alert">
          메시지를 보내지 못했습니다. 연결 상태를 확인해 주세요.
        </p>
      )}

      {closed ? (
        <p className={styles.closed}>종료된 협의라 메시지를 보낼 수 없습니다.</p>
      ) : (
        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            value={text}
            maxLength={MAX_LENGTH}
            onChange={(event) => setText(event.target.value)}
            placeholder={tradingRestricted ? '채팅 이용 제한 중' : connected ? '메시지 입력' : '채팅 연결 중...'}
            disabled={!connected || tradingRestricted}
            aria-label="메시지"
          />
          <button type="submit" disabled={!connected || tradingRestricted || !text.trim()}>
            보내기
          </button>
        </form>
      )}
    </section>
  );
}

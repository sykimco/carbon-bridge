import { Link } from 'react-router-dom';

import { Card } from '../../../components/ui/Card';
import { won } from '../../../shared/mockData';
import type { DashboardNegotiations, PendingReply } from '../useDashboardNegotiations';

import styles from './PendingReplies.module.css';

const VISIBLE_COUNT = 3;

interface PendingRepliesProps {
  negotiations: DashboardNegotiations;
}

function toRow(reply: PendingReply) {
  if (reply.kind === 'request') {
    return {
      summary: reply.summary,
      text: '협의 요청 받음',
      action: '요청 보기',
      to: '/negotiations',
    };
  }

  const { summary, theirs } = reply.negotiation;
  const to = `/negotiations/${summary.id}`;
  return reply.kind === 'consent'
    ? { summary, text: '조건 일치, 동의만 남음', action: '동의하기', to }
    : { summary, text: `${won(theirs?.unitPrice ?? 0)} 제안 받음`, action: '조건 보기', to };
}

export function PendingReplies({ negotiations }: PendingRepliesProps) {
  const { replies, isPending, isError } = negotiations;
  const hiddenCount = replies.length - VISIBLE_COUNT;

  return (
    <Card className={styles.card}>
      <h2 className={styles.title}>내 답변 대기</h2>
      {isError && (
        <p className={styles.message} role="alert">
          일부 협의를 불러오지 못했습니다.
        </p>
      )}
      {replies.slice(0, VISIBLE_COUNT).map((reply) => {
        const { summary, text, action, to } = toRow(reply);
        return (
          <Link className={styles.row} key={summary.id} to={to} state={{ returnTo: '/dashboard' }}>
            <span>
              <strong>{summary.counterpartyCompanyName}</strong>
              {text}
            </span>
            <b>{action}</b>
          </Link>
        );
      })}
      {hiddenCount > 0 && (
        <Link className={styles.more} to="/negotiations">
          {hiddenCount}건 더 보기
        </Link>
      )}
      {!replies.length && !isError && (
        <p className={styles.message}>
          {isPending ? '협의를 불러오는 중입니다.' : '지금 답할 협의가 없습니다.'}
        </p>
      )}
    </Card>
  );
}

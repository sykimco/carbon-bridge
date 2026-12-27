import { Link } from 'react-router-dom';

import { useMyListings } from '../../../features/listings/listingQueries';
import { useMyTrades } from '../../../features/trades/tradeQueries';
import type { DashboardNegotiations } from '../useDashboardNegotiations';

import styles from './SummaryStats.module.css';

interface SummaryStatsProps {
  negotiations: DashboardNegotiations;
}

function statusText(isPending: boolean, isError: boolean) {
  if (isError) return '불러오지 못했습니다';
  return isPending ? '불러오는 중' : null;
}

export function SummaryStats({ negotiations }: SummaryStatsProps) {
  const listings = useMyListings();
  const trades = useMyTrades();
  const { replies, activeCount, sentRequestCount } = negotiations;

  const countReplies = (kind: 'consent' | 'proposal' | 'request') =>
    replies.filter((reply) => reply.kind === kind).length;
  const negotiationStatus = statusText(negotiations.isPending, negotiations.isError);

  const stats = [
    {
      label: '등록 매물',
      to: '/my/listings',
      value: listings.data?.length,
      status: statusText(listings.isPending, listings.isError),
      meta: `모집 중 ${listings.data?.filter((item) => item.status === 'OPEN').length ?? 0}건`,
    },
    {
      label: '진행 중인 협의',
      to: '/negotiations',
      value: activeCount,
      status: negotiationStatus,
      meta: `보낸 요청 ${sentRequestCount}건 수락 대기`,
    },
    {
      label: '내 답변 대기',
      to: '/negotiations',
      value: replies.length,
      status: negotiationStatus,
      meta: `동의 ${countReplies('consent')} · 제안 ${countReplies('proposal')} · 요청 ${countReplies('request')}`,
      highlight: replies.length > 0,
    },
    {
      label: '합의 완료',
      to: '/trades',
      value: trades.data?.length,
      status: statusText(trades.isPending, trades.isError),
      meta: '누적',
    },
  ];

  return (
    <section className={styles.stats} aria-label="현황 요약">
      {stats.map((stat) => (
        <Link className={styles.stat} key={stat.label} to={stat.to}>
          <span>{stat.label}</span>
          <strong className={stat.highlight && !stat.status ? styles.highlight : undefined}>
            {stat.status ? '—' : `${stat.value ?? 0}건`}
          </strong>
          <small>{stat.status ?? stat.meta}</small>
        </Link>
      ))}
    </section>
  );
}

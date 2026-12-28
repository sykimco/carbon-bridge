import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { isMySale } from '../../features/trades/tradeApi';
import { useTrade } from '../../features/trades/tradeQueries';
import { amount, won } from '../../shared/mockData';
import { productCode } from '../market/marketFilters';

import styles from './TradeDetailPage.module.css';

const date = { year: 'numeric', month: 'long', day: 'numeric' } as const;

export function TradeDetailPage() {
  const navigate = useNavigate();
  const { id: tradeId } = useParams<{ id: string }>();
  const id = Number(tradeId);
  const tradeQuery = useTrade(id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return <p role="alert">올바르지 않은 합의 번호입니다.</p>;
  }
  if (tradeQuery.isPending) return <p>거래 내역을 불러오는 중...</p>;
  if (tradeQuery.isError) {
    return (
      <EmptyState
        title="거래 내역을 찾을 수 없습니다"
        text="우리 기업이 참여한 거래인지 확인해 주세요."
        action={<Button onClick={() => navigate('/trades')}>목록으로</Button>}
      />
    );
  }

  const trade = tradeQuery.data;
  const mySale = isMySale(trade);
  const agreedAt = new Date(trade.agreedAt);
  const terms = [
    ['단가', won(Number(trade.unitPrice))],
    ['수량', `${amount(trade.quantity)} t`],
    ['상품', `${productCode(trade.vintageYear)} · ${trade.vintageYear}년 배출권`],
    ['매도 기업', trade.sellerCompanyName],
    ['매수 기업', trade.buyerCompanyName],
    [
      '합의한 시각',
      agreedAt.toLocaleString('ko-KR', {
        ...date,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    ],
    ['합의 번호', `TR-${trade.id}`],
  ];

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <Link className={styles.back} to="/trades" aria-label="거래 내역으로">
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div>
          <h1>{trade.counterpartyCompanyName}</h1>
          <p>
            <b className={mySale ? styles.sell : styles.buy}>{mySale ? '매도' : '매수'}</b> ·{' '}
            {agreedAt.toLocaleDateString('ko-KR', date)} 합의
          </p>
        </div>
      </header>

      <div className={styles.columns}>
        <section className={styles.terms} aria-label="합의한 조건">
          <span>총액</span>
          <strong>{won(Number(trade.totalAmount))}</strong>
          <dl>
            {terms.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className={styles.panel} aria-label="관련 기록">
          <strong>조건 합의가 끝났습니다</strong>
          <p>실제 계약과 대금 지급은 두 기업이 따로 진행합니다. 채팅은 계속 할 수 있습니다.</p>
          <Link
            className={styles.primary}
            to={`/negotiations/${trade.negotiationId}`}
            state={{ returnTo: `/trades/${trade.id}` }}
          >
            채팅 열기
          </Link>
          <Link className={styles.secondary} to={`/market/${trade.listingId}`}>
            매물 보기
          </Link>
        </aside>
      </div>
    </div>
  );
}

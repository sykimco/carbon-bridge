import { Check, ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { isMySale } from '../../features/trades/tradeApi';
import { useTrade } from '../../features/trades/tradeQueries';
import { amount, won } from '../../shared/mockData';
import { productCode } from '../market/marketFilters';

import styles from './TradeDetailPage.module.css';

const date = { year: 'numeric', month: 'long', day: 'numeric' } as const;

/** 합의 뒤에 두 기업이 우리 서비스 밖에서 진행하는 일 */
const nextSteps = ['계약', '배출권 이전', '대금 지급'];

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
    ['매도 기업', trade.sellerCompanyName],
    ['매수 기업', trade.buyerCompanyName],
    ['상품', `${productCode(trade.vintageYear)} · ${trade.vintageYear}년 배출권`],
    ['합의 번호', `TR-${trade.id}`],
  ];

  return (
    <div className={`u-page ${styles.page}`}>
      <header className={`u-detail-heading ${styles.heading}`}>
        <Link className="u-back" to="/trades" aria-label="거래 내역으로">
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <div>
          <h1>{trade.counterpartyCompanyName}</h1>
          <p>
            <b className={mySale ? 'u-sell' : 'u-buy'}>{mySale ? '매도' : '매수'}</b> ·{' '}
            {agreedAt.toLocaleString('ko-KR', {
              ...date,
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}{' '}
            합의
          </p>
        </div>
        <div className={styles.actions}>
          <Link className={styles.secondary} to={`/market/${trade.listingId}`}>
            매물 보기
          </Link>
          <Link
            className={styles.primary}
            to={`/negotiations/${trade.negotiationId}`}
            state={{ returnTo: `/trades/${trade.id}` }}
          >
            채팅 열기
          </Link>
        </div>
      </header>

      <ol className={styles.steps} aria-label="거래 단계">
        <li className={styles.done}>
          <span className={styles.dot}>
            <Check size={12} strokeWidth={3} aria-hidden="true" />
          </span>
          <strong>조건 합의</strong>
          {agreedAt.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} 완료
        </li>
        {nextSteps.map((step) => (
          <li key={step}>
            <span className={styles.dot} />
            <strong>{step}</strong>두 기업이 직접 진행
          </li>
        ))}
      </ol>

      <dl className={styles.terms} aria-label="합의한 조건">
        <div className={styles.total}>
          <dt>총액</dt>
          <dd>{won(Number(trade.totalAmount))}</dd>
        </div>
        {terms.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <p className={styles.note}>
        Carbon Bridge에는 조건 합의까지 기록됩니다. 그다음 단계의 진행 상황은 표시하지 않습니다.
      </p>
    </div>
  );
}

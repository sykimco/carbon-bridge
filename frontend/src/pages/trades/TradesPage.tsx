import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatSummary } from '../../components/ui/StatSummary';
import { isMySale, type TradeAgreement } from '../../features/trades/tradeApi';
import { useMyTrades } from '../../features/trades/tradeQueries';
import { amount, won } from '../../shared/mockData';

import { TradeHistoryTable } from './components/TradeHistoryTable';

import styles from './TradesPage.module.css';

const tabs = [
  { key: '', label: '전체', matches: () => true },
  { key: 'sell', label: '매도', matches: isMySale },
  { key: 'buy', label: '매수', matches: (trade: TradeAgreement) => !isMySale(trade) },
];

function sumStat(label: string, trades: TradeAgreement[]) {
  return {
    label,
    value: won(trades.reduce((sum, trade) => sum + Number(trade.totalAmount), 0)),
    meta: `${amount(trades.reduce((sum, trade) => sum + trade.quantity, 0))} t`,
  };
}

export function TradesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: trades = [], isPending, isError } = useMyTrades();
  const [query, setQuery] = useState('');

  if (isPending) return <p>거래 내역을 불러오는 중...</p>;
  if (isError) return <p role="alert">거래 내역을 불러오지 못했습니다.</p>;

  const search = query.trim().toLowerCase();
  const matched = trades.filter((trade) =>
    `${trade.counterpartyCompanyName} ${trade.listingTitle}`.toLowerCase().includes(search),
  );
  const tab = tabs.find((item) => item.key === searchParams.get('side')) ?? tabs[0];
  const visible = matched.filter(tab.matches);
  const sales = trades.filter(isMySale);
  const purchases = trades.filter((trade) => !isMySale(trade));

  return (
    <div className={styles.page}>
      <h1>거래 내역</h1>

      <StatSummary
        stats={[
          {
            label: '합의한 거래',
            value: `${trades.length}건`,
            meta: `매도 ${sales.length} · 매수 ${purchases.length}`,
          },
          sumStat('매도 총액', sales),
          sumStat('매수 총액', purchases),
        ]}
      />

      <Card>
        <div className={styles.bar}>
          <div className={styles.tabs} role="group" aria-label="거래 구분">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item === tab ? styles.selected : ''}
                aria-pressed={item === tab}
                onClick={() =>
                  setSearchParams(item.key ? { side: item.key } : {}, { replace: true })
                }
              >
                {item.label} {matched.filter(item.matches).length}
              </button>
            ))}
          </div>
          <input
            className={styles.search}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="상대 기업, 매물 검색"
            aria-label="거래 검색"
          />
        </div>
        {visible.length > 0 ? (
          <TradeHistoryTable trades={visible} />
        ) : trades.length > 0 ? (
          <EmptyState title="조건에 맞는 거래가 없습니다" text="검색어나 구분을 바꿔 보세요." />
        ) : (
          <EmptyState
            title="아직 합의한 거래가 없습니다"
            text="협의방에서 양쪽이 같은 조건에 동의하면 이곳에 표시됩니다."
            action={<Button onClick={() => navigate('/negotiations')}>거래 협의 보기</Button>}
          />
        )}
      </Card>

      <p className={styles.footnote}>
        양쪽이 조건에 합의한 기록입니다. 실제 계약과 대금 지급은 두 기업이 따로 진행합니다.
      </p>
    </div>
  );
}

import { FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useMyTrades } from '../../features/trades/tradeQueries';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import TradeHistoryTable from './components/TradeHistoryTable';

import styles from './TradesPage.module.css';

export function TradesPage() {
  const navigate = useNavigate();
  const tradesQuery = useMyTrades();

  return (
    <>
      <PageHeading
        eyebrow="TRADE HISTORY"
        title="거래 내역"
        description="양측이 동의한 거래 조건 합의 기록입니다."
      />

      <div className={styles.banner}>
        <FileText size={16} />
        <span>
          여기 표시되는 것은 <strong>조건 합의 기록</strong>입니다.
          계약 체결·배출권 이전·대금 지급 상태와는 구분됩니다.
        </span>
      </div>

      <Card>
        <CardHeader
          title="조건 합의 내역"
          subtitle={
            tradesQuery.data
              ? `총 ${tradesQuery.data.length}건`
              : undefined
          }
        />

        {tradesQuery.isPending ? (
          <p>합의 내역을 불러오는 중...</p>
        ) : tradesQuery.isError ? (
          <p role="alert">합의 내역을 불러오지 못했습니다.</p>
        ) : tradesQuery.data.length > 0 ? (
          <TradeHistoryTable trades={tradesQuery.data} />
        ) : (
          <EmptyState
            title="아직 합의된 거래가 없습니다"
            text="협의실에서 양측이 같은 조건에 동의하면 이곳에 표시됩니다."
            action={
              <Button onClick={() => navigate('/negotiations')}>
                협의 보기
              </Button>
            }
          />
        )}
      </Card>
    </>
  );
}
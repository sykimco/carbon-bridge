import { FileText } from 'lucide-react';

import { usePrototype } from '../../app/PrototypeContext';
import { Button, Card, CardHeader, EmptyState, PageHeading } from '../../components/ui/Ui';
import TradeHistoryTable from './components/TradeHistoryTable';

import styles from './TradesPage.module.css';

interface TradesPageProps {
  navigate: (path: string) => void;
}

export function TradesPage({ navigate }: TradesPageProps) {
  const { negotiations, listings } = usePrototype();
  const completedNegotiations = negotiations.filter(
    (negotiation) => negotiation.status === '합의 완료',
  );

  return (
    <>
      <PageHeading
        eyebrow="TRADE HISTORY"
        title="거래 내역"
        description="양측이 제안한 조건이 일치한 협의 기록입니다."
      />

      <div className={styles.banner}>
        <FileText size={16} />
        <span>
          여기 표시되는 것은 <strong>조건 합의 기록</strong>입니다. 계약 체결·배출권 이전·대금 지급
          상태와는 구분됩니다.
        </span>
      </div>

      <Card>
        <CardHeader title="조건 합의 내역" subtitle={`총 ${completedNegotiations.length}건`} />
        {completedNegotiations.length > 0 ? (
          <TradeHistoryTable
            negotiations={completedNegotiations}
            listings={listings}
            navigate={navigate}
          />
        ) : (
          <EmptyState
            title="아직 합의된 거래가 없습니다"
            text="협의실에서 양측이 같은 수량과 단가를 제안하면 이곳에 표시됩니다."
            action={<Button onClick={() => navigate('/negotiations')}>협의 보기</Button>}
          />
        )}
      </Card>
    </>
  );
}

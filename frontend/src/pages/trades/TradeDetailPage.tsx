import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { useTrade } from '../../features/trades/tradeQueries';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './TradeDetailPage.module.css';

const number = (value: number | string) =>
  Number(value).toLocaleString('ko-KR');

export function TradeDetailPage() {
  const navigate = useNavigate();
  const { id: tradeId } = useParams<{ id: string }>();
  const id = Number(tradeId);
  const validId = Number.isSafeInteger(id) && id > 0;
  const tradeQuery = useTrade(id);

  if (!validId) {
    return <p role="alert">올바르지 않은 합의 번호입니다.</p>;
  }
  if (tradeQuery.isPending) {
    return <p>합의 내역을 불러오는 중...</p>;
  }
  if (tradeQuery.isError) {
    return (
      <EmptyState
        title="합의 내역을 찾을 수 없습니다"
        text="본인 기업이 참여한 합의 기록인지 확인해 주세요."
        action={
          <Button onClick={() => navigate('/trades')}>목록으로</Button>
        }
      />
    );
  }

  const trade = tradeQuery.data;

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/trades')}>
        <ArrowLeft size={13} /> 거래 내역으로 돌아가기
      </button>

      <PageHeading
        eyebrow={`TRADE / #TR-${trade.id}`}
        title="거래 조건 합의 상세"
        description={`${trade.counterpartyCompanyName} · KAU ${trade.vintageYear}`}
        action={<Badge tone="purple">조건 합의</Badge>}
      />

      <div className={styles.detailGrid}>
        <Card>
          <CardHeader title="최종 합의 조건" />
          <div className={styles.facts}>
            <div>
              <span>매도기업</span>
              <strong>{trade.sellerCompanyName}</strong>
            </div>
            <div>
              <span>매수기업</span>
              <strong>{trade.buyerCompanyName}</strong>
            </div>
            <div>
              <span>거래 상품</span>
              <strong>KAU {trade.vintageYear}</strong>
            </div>
            <div>
              <span>합의 수량</span>
              <strong>{number(trade.quantity)} t</strong>
            </div>
            <div>
              <span>합의 단가</span>
              <strong>{number(trade.unitPrice)}원/t</strong>
            </div>
            <div>
              <span>원본 게시물</span>
              <button onClick={() => navigate(`/market/${trade.listingId}`)}>
                #{trade.listingId} 보기 <ArrowRight size={11} />
              </button>
            </div>
          </div>
          <div className={styles.total}>
            <span>합의 총액</span>
            <strong>{number(trade.totalAmount)}원</strong>
          </div>
        </Card>

        <Card>
          <CardHeader title="합의 기록" />
          <div className={styles.timeline}>
            <p>
              합의 시각: {new Date(trade.agreedAt).toLocaleString('ko-KR')}
            </p>
            <button
              onClick={() => navigate(`/negotiations/${trade.negotiationId}`)}
            >
              협의 기록 확인 <ArrowRight size={12} />
            </button>
          </div>
        </Card>
      </div>

      <div className={styles.banner}>
        <FileText size={16} />
        <span>
          조건 합의는 플랫폼 내 협의 결과입니다. 실제 계약, 배출권 이전,
          대금 지급은 당사자가 별도로 진행해야 합니다.
        </span>
      </div>
    </>
  );
}
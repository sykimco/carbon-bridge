import { ArrowLeft, ArrowRight, Check, FileText } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';

import styles from './TradeDetailPage.module.css';

export function TradeDetailPage() {
  const navigate = useNavigate();
  const { id: tradeId } = useParams<{ id: string }>();
  const id = Number(tradeId);
  const { negotiations, listings } = usePrototype();
  const negotiation = negotiations.find((item) => item.id === id && item.status === '합의 완료');
  const listing = listings.find((item) => item.id === negotiation?.listingId);

  if (!negotiation || !listing) {
    return (
      <EmptyState
        title="거래 내역을 찾을 수 없습니다"
        text="합의 기록을 확인하세요."
        action={<Button onClick={() => navigate('/trades')}>목록으로</Button>}
      />
    );
  }

  const seller =
    listing.side === '매도'
      ? listing.company
      : listing.owned
        ? negotiation.company
        : '탄소브릿지 데모기업';
  const buyer =
    listing.side === '매수'
      ? listing.company
      : listing.owned
        ? negotiation.company
        : '탄소브릿지 데모기업';
  const quantity = negotiation.myProposal?.quantity || 0;
  const price = negotiation.myProposal?.price || 0;

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/trades')}>
        <ArrowLeft size={13} /> 거래 내역으로 돌아가기
      </button>
      <PageHeading
        eyebrow={`TRADE / #TR-${id}`}
        title="거래 조건 합의 상세"
        description={`${negotiation.company} · KAU ${listing.vintage}`}
        action={<Badge tone="purple">조건 합의</Badge>}
      />

      <div className={styles.detailGrid}>
        <Card>
          <CardHeader title="최종 합의 조건" />
          <div className={styles.facts}>
            <div>
              <span>매도기업</span>
              <strong>{seller}</strong>
            </div>
            <div>
              <span>매수기업</span>
              <strong>{buyer}</strong>
            </div>
            <div>
              <span>거래 상품</span>
              <strong>KAU {listing.vintage}</strong>
            </div>
            <div>
              <span>확정 수량</span>
              <strong>{amount(quantity)} t</strong>
            </div>
            <div>
              <span>확정 단가</span>
              <strong>{won(price)} / t</strong>
            </div>
            <div>
              <span>원본 게시물</span>
              <button onClick={() => navigate(`/market/${listing.id}`)}>
                #{listing.id} 보기 <ArrowRight size={11} />
              </button>
            </div>
          </div>
          <div className={styles.total}>
            <span>합의 총액</span>
            <strong>{won(quantity * price)}</strong>
          </div>
        </Card>

        <Card>
          <CardHeader title="진행 이력" />
          <div className={styles.timeline}>
            <p>
              <Check size={12} /> 협의 요청 접수
            </p>
            <p>
              <Check size={12} /> 거래 조건 제안
            </p>
            <p>
              <Check size={12} /> 양측 조건 일치
            </p>
            <button onClick={() => navigate(`/negotiations/${negotiation.id}`)}>
              협의 기록 확인 <ArrowRight size={12} />
            </button>
          </div>
        </Card>
      </div>

      <div className={styles.banner}>
        <FileText size={16} />
        <span>
          조건 합의는 플랫폼 내 협의 결과입니다. 실제 계약, 배출권 이전, 대금 지급은 당사자가 별도로
          진행해야 합니다.
        </span>
      </div>
    </>
  );
}

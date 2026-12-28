import { Link } from 'react-router-dom';

import { Card } from '../../../components/ui/Card';
import { amount, won } from '../../../shared/mockData';
import type { ActiveNegotiation, DashboardNegotiations } from '../useDashboardNegotiations';

import styles from './ActiveNegotiations.module.css';

const VISIBLE_COUNT = 5;

interface ActiveNegotiationsProps {
  negotiations: DashboardNegotiations;
}

function TermsGap({ negotiation }: { negotiation: ActiveNegotiation }) {
  const { mine, theirs, termsMatch } = negotiation;
  if (termsMatch) return <strong className={styles.match}>일치</strong>;
  if (!mine || !theirs) {
    return <span>{!mine && !theirs ? '제안 전' : mine ? '상대 제안 대기' : '내 제안 필요'}</span>;
  }

  const priceGap = Math.abs(mine.unitPrice - theirs.unitPrice);
  const quantityGap = Math.abs(mine.quantity - theirs.quantity);
  return (
    <>
      {priceGap > 0 && <strong className={styles.gap}>{won(priceGap)}</strong>}
      {quantityGap > 0 && <small>수량 {amount(quantityGap)} t 차이</small>}
    </>
  );
}

export function ActiveNegotiations({ negotiations }: ActiveNegotiationsProps) {
  const { active, isPending, isError } = negotiations;

  return (
    <Card plain>
      <div className={styles.heading}>
        <h2>진행 중인 협의</h2>
        <Link to="/negotiations">전체 보기</Link>
      </div>
      {isError && (
        <p className={styles.message} role="alert">
          일부 협의를 불러오지 못했습니다.
        </p>
      )}
      {active.length > 0 && (
        <div className="u-scroll-x">
          <table className={`u-table ${styles.table}`}>
            <thead>
              <tr>
                <th scope="col">상대 기업</th>
                <th scope="col">구분</th>
                <th scope="col">수량</th>
                <th scope="col">내 단가</th>
                <th scope="col">상대 단가</th>
                <th scope="col">남은 차이</th>
              </tr>
            </thead>
            <tbody>
              {active.slice(0, VISIBLE_COUNT).map((negotiation) => {
                const { summary, sellerIsMe, listingQuantity, mine, theirs } = negotiation;
                return (
                  <tr key={summary.id}>
                    <th scope="row">
                      <Link to={`/negotiations/${summary.id}`} state={{ returnTo: '/dashboard' }}>
                        {summary.counterpartyCompanyName}
                      </Link>
                      <small>
                        KAU{String(summary.vintageYear).slice(-2)} ·{' '}
                        {new Date(summary.updatedAt).toLocaleString('ko-KR', {
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false,
                        })}
                      </small>
                    </th>
                    <td className={sellerIsMe ? 'u-sell' : 'u-buy'}>
                      {sellerIsMe ? '매도' : '매수'}
                    </td>
                    <td>{amount(mine?.quantity ?? theirs?.quantity ?? listingQuantity)} t</td>
                    <td>{mine ? won(mine.unitPrice) : '—'}</td>
                    <td>{theirs ? won(theirs.unitPrice) : '—'}</td>
                    <td>
                      <TermsGap negotiation={negotiation} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!active.length && !isError && (
        <p className={styles.message}>
          {isPending ? '협의를 불러오는 중입니다.' : '진행 중인 협의가 없습니다.'}
        </p>
      )}
    </Card>
  );
}

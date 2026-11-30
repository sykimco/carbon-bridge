import { ArrowRight, Bell, Check, ClipboardList, MessageSquareText, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { amount, won } from '../../shared/mockData';
import { isListingMarketable } from '../../shared/listingVisibility';
import { DEMO_COMPANY, getNegotiationParticipants } from '../../shared/negotiationParticipants';
import { mockAllowancePrices } from '../../shared/allowancePriceMock';
import { AllowancePriceChart } from './AllowancePriceChart';

import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { listings, negotiations, notifications } = usePrototype();
  const mine = listings.filter((item) => item.owned);
  const active = negotiations.filter((item) => item.status === '협의 중');
  const pending = negotiations.filter((item) => item.status === '요청 대기');
  const incomingRequests = pending.filter((item) => {
    const listing = listings.find((entry) => entry.id === item.listingId);
    return listing && getNegotiationParticipants(item, listing).recipient === DEMO_COMPANY;
  });
  const completed = negotiations.filter((item) => item.status === '합의 완료');
  const unreadMessages = negotiations.reduce((sum, item) => sum + item.unread, 0);
  const recentListings = [...listings]
    .filter(isListingMarketable)
    .sort((left, right) => right.date.localeCompare(left.date) || right.id - left.id)
    .slice(0, 5);
  const recentNegotiations = negotiations.slice(0, 4).map((negotiation) => ({
    ...negotiation,
    vintage: listings.find((item) => item.id === negotiation.listingId)?.vintage,
  }));
  const stats = [
    {
      label: '나의 등록 매물',
      value: mine.length,
      meta: `모집 중 ${mine.filter((item) => item.status === '모집 중').length}건`,
      icon: ClipboardList,
      path: '/my/listings',
    },
    {
      label: '진행 중인 협의',
      value: active.length,
      meta: `요청 대기 ${pending.length}건`,
      icon: MessageSquareText,
      path: '/negotiations',
    },
    {
      label: '합의 완료',
      value: completed.length,
      meta: '누적 조건 합의',
      icon: Check,
      path: '/trades',
    },
    {
      label: '미확인 알림',
      value: notifications.length,
      meta: '새 알림',
      icon: Bell,
    },
  ];

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <div>
          <h1>거래 현황</h1>
          <p>탄소브릿지 데모기업 · 거래 및 협의 현황</p>
        </div>
        <Button onClick={() => navigate('/my/listings/new')}>
          <Plus size={12} /> 거래 등록
        </Button>
      </div>

      <div className={styles.stats}>
        {stats.map((stat) => {
          const content = (
            <>
              <span className={styles.statLabel}>{stat.label}</span>
              <span className={styles.statIcon}>
                <stat.icon size={15} strokeWidth={1.35} />
              </span>
              <strong>{amount(stat.value)}</strong>
              <small>{stat.meta}</small>
            </>
          );

          return stat.path ? (
            <button
              className={`${styles.stat} ${styles.statButton}`}
              key={stat.label}
              onClick={() => navigate(stat.path)}
              type="button"
            >
              {content}
            </button>
          ) : (
            <div className={styles.stat} key={stat.label}>
              {content}
            </div>
          );
        })}
      </div>

      <div className={styles.middleGrid}>
        <AllowancePriceChart dataset={mockAllowancePrices} />

        <Card className={styles.tasksCard}>
          <div className={styles.cardHeading}>
            <div className={styles.titledIcon}>
              <span className={styles.outlineIcon}>
                <Bell size={13} />
              </span>
              <h2>확인할 업무</h2>
            </div>
          </div>
          <div className={styles.taskList}>
            <button className={styles.taskRow} onClick={() => navigate('/negotiations')}>
              <span>
                <strong>새 협의 요청</strong>
                <small>받은 요청에서 수락 또는 거절</small>
              </span>
              <b>{incomingRequests.length}건</b>
            </button>
            <button className={styles.taskRow} onClick={() => navigate('/negotiations')}>
              <span>
                <strong>안 읽은 메시지</strong>
                <small>협의실 메시지</small>
              </span>
              <b>{unreadMessages}건</b>
            </button>
            <button className={styles.taskRow} onClick={() => navigate('/negotiations')}>
              <span>
                <strong>확인이 필요한 거래 제안</strong>
                <small>확인 상태 데이터 미지원</small>
              </span>
              <b>—</b>
            </button>
          </div>
        </Card>
      </div>

      <div className={styles.bottomGrid}>
        <Card className={styles.listingsCard}>
          <div className={styles.cardHeading}>
            <div className={styles.titledIcon}>
              <span className={styles.outlineIcon}>
                <ClipboardList size={13} />
              </span>
              <h2>최근 거래 매물</h2>
            </div>
            <button onClick={() => navigate('/market')}>
              전체 보기 <ArrowRight size={11} />
            </button>
          </div>
          {recentListings.length ? (
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr>
                    <th>게시물 · 대상 연도</th>
                    <th>구분</th>
                    <th>등록 기업</th>
                    <th>거래 수량</th>
                    <th>희망 단가</th>
                  </tr>
                </thead>
                <tbody>
                  {recentListings.map((item) => (
                    <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}>
                      <td>
                        <strong>{item.title}</strong>
                        <small>KAU {item.vintage}</small>
                      </td>
                      <td>
                        <Badge tone={item.side === '매도' ? 'red' : 'green'}>{item.side}</Badge>
                      </td>
                      <td>{item.company}</td>
                      <td>{amount(item.quantity)}t</td>
                      <td>{won(item.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="거래 매물이 없습니다"
              text="새 거래 매물이 등록되면 이곳에 표시됩니다."
            />
          )}
        </Card>

        <Card className={styles.negotiationsCard}>
          <div className={styles.cardHeading}>
            <div className={styles.titledIcon}>
              <span className={styles.outlineIcon}>
                <MessageSquareText size={13} />
              </span>
              <h2>최근 협의</h2>
            </div>
            <button onClick={() => navigate('/negotiations')}>
              전체 보기 <ArrowRight size={11} />
            </button>
          </div>
          {recentNegotiations.length ? (
            <div className={styles.negotiationList}>
              {recentNegotiations.map((item) => (
                <button
                  className={styles.negotiationRow}
                  key={item.id}
                  onClick={() =>
                    item.status === '요청 대기' || item.status === '거절됨'
                      ? navigate('/negotiations')
                      : navigate(`/negotiations/${item.id}`, {
                          state: { returnTo: '/dashboard' },
                        })
                  }
                >
                  <span className={styles.negotiationMain}>
                    <strong>{item.company}</strong>
                    <small>{item.vintage ? `KAU ${item.vintage}` : 'KAU 종목 정보 없음'}</small>
                  </span>
                  <span className={styles.negotiationMeta}>
                    <Badge
                      tone={
                        item.status === '협의 중'
                          ? 'green'
                          : item.status === '요청 대기'
                            ? 'amber'
                            : 'neutral'
                      }
                    >
                      {item.status}
                    </Badge>
                    <small>{item.updated}</small>
                    {item.unread > 0 && <em>안 읽음 {item.unread}</em>}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState title="최근 협의가 없습니다" text="협의가 시작되면 이곳에 표시됩니다." />
          )}
        </Card>
      </div>
      <p className={styles.disclaimer}>
        시세는 시연용 예시 데이터이며 실제 KRX 시세가 아닙니다. 조건 합의는 실제 계약·배출권
        이전·대금 지급을 의미하지 않습니다.
      </p>
    </div>
  );
}

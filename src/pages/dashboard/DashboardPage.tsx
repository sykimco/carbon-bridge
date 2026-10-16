import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CircleDollarSign,
  ClipboardList,
  MessageSquareText,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { usePrototype } from '../../app/PrototypeContext';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card } from '../../components/ui/Ui';
import { amount, won } from '../../shared/mockData';
import { ActivityChart } from './ActivityChart';
import styles from './DashboardPage.module.css';

const periods = ['30일', '90일', '1년'] as const;
export default function DashboardPage() {
  const navigate = useNavigate();
  const { listings, negotiations, notifications } = usePrototype();
  const [period, setPeriod] = useState<(typeof periods)[number]>('90일');
  const [point, setPoint] = useState(4);
  const mine = listings.filter((item) => item.owned);
  const active = negotiations.filter((item) => item.status === '협의 중');
  const pending = negotiations.filter((item) => item.status === '요청 대기');
  const completed = negotiations.filter((item) => item.status === '합의 완료');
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
      meta: `대기 중 ${pending.length}건`,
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
      label: '등록 거래 규모',
      value: `${(mine.reduce((sum, item) => sum + item.quantity * item.price, 0) / 100000000).toFixed(2)}억`,
      meta: '희망 총액 기준',
      icon: CircleDollarSign,
      path: '/my/listings',
    },
  ];
  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <div>
          <h1>거래 현황</h1>
          <p>탄소브릿지 데모기업 · 거래 및 협의 현황</p>
        </div>
        <div className={styles.headingActions}>
          <div className={styles.periods} aria-label="조회 기간">
            {periods.map((value) => (
              <button
                key={value}
                className={period === value ? styles.periodActive : ''}
                onClick={() => {
                  setPeriod(value);
                  setPoint(4);
                }}
              >
                {value}
              </button>
            ))}
          </div>
          <Button onClick={() => navigate('/my/listings/new')}>
            <Plus size={12} /> 거래 등록
          </Button>
        </div>
      </div>

      <div className={styles.stats}>
        {stats.map((stat) => (
          <button className={styles.stat} key={stat.label} onClick={() => navigate(stat.path)}>
            <span className={styles.statLabel}>{stat.label}</span>
            <span className={styles.statIcon}>
              <stat.icon size={15} strokeWidth={1.35} />
            </span>
            <strong>{typeof stat.value === 'number' ? amount(stat.value) : stat.value}</strong>
            <small>{stat.meta}</small>
          </button>
        ))}
      </div>

      <div className={styles.middleGrid}>
        <ActivityChart period={period} point={point} onPointChange={setPoint} />

        <Card className={styles.overviewCard}>
          <div className={styles.infoSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.outlineIcon}>
                <TrendingUp size={13} />
              </span>
              <h2>거래 요약</h2>
            </div>
            <div className={styles.summaryRow}>
              <span>등록 매물</span>
              <strong>{mine.length}건</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>모집 중</span>
              <strong>{mine.filter((item) => item.status === '모집 중').length}건</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>진행 중 협의</span>
              <strong>{active.length}건</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>합의 완료</span>
              <strong>{completed.length}건</strong>
            </div>
          </div>
          <div className={styles.infoSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.outlineIcon}>
                <Bell size={13} />
              </span>
              <h2>확인할 업무</h2>
            </div>
            <button className={styles.taskRow} onClick={() => navigate('/negotiations')}>
              <span>새 협의 요청</span>
              <strong>{pending.length}건</strong>
            </button>
            <button className={styles.taskRow} onClick={() => navigate('/negotiations')}>
              <span>안 읽은 메시지</span>
              <strong>{negotiations.reduce((sum, item) => sum + item.unread, 0)}건</strong>
            </button>
            <button className={styles.taskRow} onClick={() => navigate('/support/notices')}>
              <span>새 알림</span>
              <strong>{notifications.length}건</strong>
            </button>
          </div>
        </Card>
      </div>

      <div className={styles.bottomGrid}>
        <Card>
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
          <div className={`${styles.tableWrap} u-scroll-x`}>
            <table>
              <thead>
                <tr>
                  <th>게시물</th>
                  <th>등록 기업</th>
                  <th>구분</th>
                  <th>수량</th>
                  <th>희망 단가</th>
                </tr>
              </thead>
              <tbody>
                {listings.slice(0, 6).map((item) => (
                  <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}>
                    <td>{item.title}</td>
                    <td>{item.company}</td>
                    <td>
                      <Badge tone={item.side === '매도' ? 'red' : 'green'}>{item.side}</Badge>
                    </td>
                    <td>{amount(item.quantity)}t</td>
                    <td>{won(item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <div className={styles.cardHeading}>
            <div className={styles.titledIcon}>
              <span className={styles.outlineIcon}>
                <MessageSquareText size={13} />
              </span>
              <h2>협의 상태</h2>
            </div>
            <button onClick={() => navigate('/negotiations')}>
              전체 보기 <ArrowRight size={11} />
            </button>
          </div>
          <div className={styles.distributionBody}>
            <strong>{negotiations.length}건</strong>
            <span>전체 거래 협의</span>
            <div className={styles.barGroup}>
              <div className={styles.barLabel}>
                <span>협의 중</span>
                <b>{active.length}건</b>
              </div>
              <div className={styles.barTrack}>
                <i
                  className={styles.barGreen}
                  style={{
                    width: `${Math.max(5, (active.length / Math.max(negotiations.length, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className={styles.barGroup}>
              <div className={styles.barLabel}>
                <span>요청 대기</span>
                <b>{pending.length}건</b>
              </div>
              <div className={styles.barTrack}>
                <i
                  className={styles.barYellow}
                  style={{
                    width: `${Math.max(5, (pending.length / Math.max(negotiations.length, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className={styles.barGroup}>
              <div className={styles.barLabel}>
                <span>합의 완료</span>
                <b>{completed.length}건</b>
              </div>
              <div className={styles.barTrack}>
                <i
                  className={styles.barPurple}
                  style={{
                    width: `${Math.max(5, (completed.length / Math.max(negotiations.length, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </Card>
      </div>
      <p className={styles.disclaimer}>
        표시된 기업·금액·활동 추이는 프로토타입 예시 데이터입니다. 조건 합의는 실제 계약·배출권
        이전·대금 지급을 의미하지 않습니다.
      </p>
    </div>
  );
}

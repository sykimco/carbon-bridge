import { useState } from 'react';
import { ArrowRight, Bell, Check, CircleDollarSign, ClipboardList, MessageSquareText, Plus, TrendingUp } from 'lucide-react';
import { usePrototype } from '../../app/PrototypeContext';
import { Badge, Button, Card } from '../../components/ui/Ui';
import { amount, won } from '../../shared/mockData';
import styles from './DashboardPage.module.css';

const periods = ['30일', '90일', '1년'] as const;
const chartSeries = {
  '30일': [11, 8, 10, 15, 18, 15, 11, 12, 20],
  '90일': [18, 9, 11, 17, 23, 18, 11, 12, 24],
  '1년': [7, 9, 13, 12, 16, 20, 18, 22, 26],
};
const monthLabels = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월'];

export default function DashboardPage({ navigate }: { navigate: (path: string) => void }) {
  const { listings, negotiations, notifications } = usePrototype();
  const [period, setPeriod] = useState<typeof periods[number]>('90일');
  const [point, setPoint] = useState(4);
  const mine = listings.filter(item => item.owned);
  const active = negotiations.filter(item => item.status === '협의 중');
  const pending = negotiations.filter(item => item.status === '요청 대기');
  const completed = negotiations.filter(item => item.status === '합의 완료');
  const stats = [
    { label: '나의 등록 매물', value: mine.length, meta: `모집 중 ${mine.filter(item => item.status === '모집 중').length}건`, icon: ClipboardList, path: '/my/listings' },
    { label: '진행 중인 협의', value: active.length, meta: `대기 중 ${pending.length}건`, icon: MessageSquareText, path: '/negotiations' },
    { label: '합의 완료', value: completed.length, meta: '누적 조건 합의', icon: Check, path: '/trades' },
    { label: '등록 거래 규모', value: `${(mine.reduce((sum, item) => sum + item.quantity * item.price, 0) / 100000000).toFixed(2)}억`, meta: '희망 총액 기준', icon: CircleDollarSign, path: '/my/listings' },
  ];
  const values = chartSeries[period];
  const x = (i: number) => 42 + i * 72;
  const y = (v: number) => 203 - v * 5.9;
  const polyline = values.map((value, index) => `${x(index)},${y(value)}`).join(' ');
  return <div className={styles.dashboard}>
    <div className={styles.heading}><div><h1>거래 현황</h1><p>탄소브릿지 데모기업 · 거래 및 협의 현황</p></div><div className={styles.headingActions}><div className={styles.periods} aria-label="조회 기간">{periods.map(value => <button key={value} className={period === value ? styles.periodActive : ''} onClick={() => { setPeriod(value); setPoint(4); }}>{value}</button>)}</div><Button onClick={() => navigate('/my/listings/new')}><Plus size={12}/> 거래 등록</Button></div></div>

    <div className={styles.stats}>{stats.map(stat => <button className={styles.stat} key={stat.label} onClick={() => navigate(stat.path)}><span className={styles.statLabel}>{stat.label}</span><span className={styles.statIcon}><stat.icon size={15} strokeWidth={1.35}/></span><strong>{typeof stat.value === 'number' ? amount(stat.value) : stat.value}</strong><small>{stat.meta}</small></button>)}</div>

    <div className={styles.middleGrid}>
      <Card className={styles.chartCard}><div className={styles.cardHeading}><div><h2>거래 활동</h2><p>등록 매물과 협의 활동의 흐름</p></div><span>건 · {period}</span></div><div className={styles.chartWrap}><div className={styles.chartYAxis}><span>30</span><span>20</span><span>10</span><span>0</span></div><svg viewBox="0 0 660 226" preserveAspectRatio="none" role="img" aria-label={`${period} 거래 활동 차트`}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(index => <line key={`v${index}`} className={index === point ? styles.focusGrid : styles.verticalGrid} x1={x(index)} x2={x(index)} y1="12" y2="204" />)}
        {[26, 85, 144, 203].map(value => <line key={`h${value}`} className={styles.horizontalGrid} x1="42" x2="618" y1={value} y2={value} />)}
        <polyline className={styles.chartLine} points={polyline} />
        <circle className={styles.focusHalo} cx={x(point)} cy={y(values[point])} r="6"/>
        <circle className={styles.focusDot} cx={x(point)} cy={y(values[point])} r="3"/>
        {values.map((value, index) => <circle className={styles.hitPoint} key={index} cx={x(index)} cy={y(value)} r="18" onMouseEnter={() => setPoint(index)} onFocus={() => setPoint(index)} tabIndex={0} aria-label={`${monthLabels[index]} ${value}건`} />)}
      </svg><div className={styles.chartTip} style={{ left: `${(x(point) / 660) * 100}%`, top: `${(y(values[point]) / 226) * 100}%` }}>{values[point]}건</div><div className={styles.chartMonths}>{monthLabels.map(label => <span key={label}>{label}</span>)}</div></div></Card>

      <Card className={styles.overviewCard}><div className={styles.infoSection}><div className={styles.sectionTitle}><span className={styles.outlineIcon}><TrendingUp size={13}/></span><h2>거래 요약</h2></div><div className={styles.summaryRow}><span>등록 매물</span><strong>{mine.length}건</strong></div><div className={styles.summaryRow}><span>모집 중</span><strong>{mine.filter(item => item.status === '모집 중').length}건</strong></div><div className={styles.summaryRow}><span>진행 중 협의</span><strong>{active.length}건</strong></div><div className={styles.summaryRow}><span>합의 완료</span><strong>{completed.length}건</strong></div></div><div className={styles.infoSection}><div className={styles.sectionTitle}><span className={styles.outlineIcon}><Bell size={13}/></span><h2>확인할 업무</h2></div><button className={styles.taskRow} onClick={() => navigate('/negotiations')}><span>새 협의 요청</span><strong>{pending.length}건</strong></button><button className={styles.taskRow} onClick={() => navigate('/negotiations')}><span>안 읽은 메시지</span><strong>{negotiations.reduce((sum, item) => sum + item.unread, 0)}건</strong></button><button className={styles.taskRow} onClick={() => navigate('/support/notices')}><span>새 알림</span><strong>{notifications.length}건</strong></button></div></Card>
    </div>

    <div className={styles.bottomGrid}><Card><div className={styles.cardHeading}><div className={styles.titledIcon}><span className={styles.outlineIcon}><ClipboardList size={13}/></span><h2>최근 거래 매물</h2></div><button onClick={() => navigate('/market')}>전체 보기 <ArrowRight size={11}/></button></div><div className={styles.tableWrap}><table><thead><tr><th>게시물</th><th>등록 기업</th><th>구분</th><th>수량</th><th>희망 단가</th></tr></thead><tbody>{listings.slice(0, 6).map(item => <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}><td>{item.title}</td><td>{item.company}</td><td><Badge tone={item.side === '매도' ? 'red' : 'green'}>{item.side}</Badge></td><td>{amount(item.quantity)}t</td><td>{won(item.price)}</td></tr>)}</tbody></table></div></Card>
    <Card className={styles.distributionCard}><div className={styles.cardHeading}><div className={styles.titledIcon}><span className={styles.outlineIcon}><MessageSquareText size={13}/></span><h2>협의 상태</h2></div><button onClick={() => navigate('/negotiations')}>전체 보기 <ArrowRight size={11}/></button></div><div className={styles.distributionBody}><strong>{negotiations.length}건</strong><span>전체 거래 협의</span><div className={styles.barGroup}><div className={styles.barLabel}><span>협의 중</span><b>{active.length}건</b></div><div className={styles.barTrack}><i className={styles.barGreen} style={{ width: `${Math.max(5, active.length / Math.max(negotiations.length, 1) * 100)}%` }}/></div></div><div className={styles.barGroup}><div className={styles.barLabel}><span>요청 대기</span><b>{pending.length}건</b></div><div className={styles.barTrack}><i className={styles.barYellow} style={{ width: `${Math.max(5, pending.length / Math.max(negotiations.length, 1) * 100)}%` }}/></div></div><div className={styles.barGroup}><div className={styles.barLabel}><span>합의 완료</span><b>{completed.length}건</b></div><div className={styles.barTrack}><i className={styles.barPurple} style={{ width: `${Math.max(5, completed.length / Math.max(negotiations.length, 1) * 100)}%` }}/></div></div></div></Card></div>
    <p className={styles.disclaimer}>표시된 기업·금액·활동 추이는 프로토타입 예시 데이터입니다. 조건 합의는 실제 계약·배출권 이전·대금 지급을 의미하지 않습니다.</p>
  </div>;
}

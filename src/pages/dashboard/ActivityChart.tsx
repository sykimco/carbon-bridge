import { Card } from '../../components/ui/Ui';
import styles from './ActivityChart.module.css';
export type DashboardPeriod = '30일' | '90일' | '1년';

interface ActivityChartProps {
  period: DashboardPeriod;
  point: number;
  onPointChange: (point: number) => void;
}
const chartSeries = {
  '30일': [11, 8, 10, 15, 18, 15, 11, 12, 20],
  '90일': [18, 9, 11, 17, 23, 18, 11, 12, 24],
  '1년': [7, 9, 13, 12, 16, 20, 18, 22, 26],
};
const monthLabels = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월'];

export function ActivityChart({ period, point, onPointChange }: ActivityChartProps) {
  const values = chartSeries[period];
  const x = (index: number) => 42 + index * 72;
  const y = (value: number) => 203 - value * 5.9;
  const polyline = values.map((value, index) => `${x(index)},${y(value)}`).join(' ');

  return (
    <Card className={styles.chartCard}>
      <div className={styles.cardHeading}>
        <div>
          <h2>거래 활동</h2>
          <p>등록 매물과 협의 활동의 흐름</p>
        </div>
        <span>건 · {period}</span>
      </div>
      <div className={styles.chartWrap}>
        <div className={styles.chartYAxis}>
          <span>30</span>
          <span>20</span>
          <span>10</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 660 226"
          preserveAspectRatio="none"
          role="img"
          aria-label={`${period} 거래 활동 차트`}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
            <line
              key={`v${index}`}
              className={index === point ? styles.focusGrid : styles.verticalGrid}
              x1={x(index)}
              x2={x(index)}
              y1="12"
              y2="204"
            />
          ))}
          {[26, 85, 144, 203].map((value) => (
            <line
              key={`h${value}`}
              className={styles.horizontalGrid}
              x1="42"
              x2="618"
              y1={value}
              y2={value}
            />
          ))}
          <polyline className={styles.chartLine} points={polyline} />
          <circle className={styles.focusHalo} cx={x(point)} cy={y(values[point])} r="6" />
          <circle className={styles.focusDot} cx={x(point)} cy={y(values[point])} r="3" />
          {values.map((value, index) => (
            <circle
              className={styles.hitPoint}
              key={index}
              cx={x(index)}
              cy={y(value)}
              r="18"
              onMouseEnter={() => onPointChange(index)}
              onFocus={() => onPointChange(index)}
              tabIndex={0}
              aria-label={`${monthLabels[index]} ${value}건`}
            />
          ))}
        </svg>
        <div
          className={styles.chartTip}
          style={{
            left: `${(x(point) / 660) * 100}%`,
            top: `${(y(values[point]) / 226) * 100}%`,
          }}
        >
          {values[point]}건
        </div>
        <div className={styles.chartMonths}>
          {monthLabels.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>
    </Card>
  );
}

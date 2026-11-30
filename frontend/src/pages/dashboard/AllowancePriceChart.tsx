import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type Time,
} from 'lightweight-charts';

import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  allowancePeriods,
  allowanceProductCodes,
  selectAllowancePrices,
  selectProductPrices,
} from '../../shared/allowancePriceMock';
import { amount } from '../../shared/mockData';
import type {
  AllowancePeriod,
  AllowancePrice,
  AllowancePriceDataset,
  AllowanceProductCode,
} from '../../shared/allowancePriceTypes';

import styles from './AllowancePriceChart.module.css';

interface ChartSeries {
  chart: IChartApi;
  price: ISeriesApi<'Line'>;
  volume: ISeriesApi<'Histogram'>;
}

function chartDate(time: Time): string {
  if (typeof time === 'string') return time;
  if (typeof time === 'number') return new Date(time * 1000).toISOString().slice(0, 10);
  return `${time.year}-${String(time.month).padStart(2, '0')}-${String(time.day).padStart(2, '0')}`;
}

interface AllowancePriceChartProps {
  dataset: AllowancePriceDataset;
}

export function AllowancePriceChart({ dataset }: AllowancePriceChartProps) {
  const [productCode, setProductCode] = useState<AllowanceProductCode>('KAU25');
  const [period, setPeriod] = useState<AllowancePeriod>('3개월');
  const [hovered, setHovered] = useState<AllowancePrice | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ChartSeries | null>(null);

  const productPrices = useMemo(
    () => selectProductPrices(dataset, productCode),
    [dataset, productCode],
  );
  const points = useMemo(
    () => selectAllowancePrices(dataset, productCode, period),
    [dataset, productCode, period],
  );
  const pricesByDate = useMemo(
    () =>
      new Map(
        productPrices.map((price, index) => [
          price.date,
          { price, previous: productPrices[index - 1] },
        ]),
      ),
    [productPrices],
  );
  const pricesByDateRef = useRef(pricesByDate);
  pricesByDateRef.current = pricesByDate;

  const latest = points.at(-1);
  const latestPrevious = latest ? pricesByDate.get(latest.date)?.previous : undefined;
  const latestChange =
    latest && latestPrevious ? latest.closingPrice - latestPrevious.closingPrice : null;
  const latestPercent =
    latestChange !== null && latestPrevious
      ? (latestChange / latestPrevious.closingPrice) * 100
      : null;
  const displayed = hovered ?? latest;
  const displayedPrevious = displayed ? pricesByDate.get(displayed.date)?.previous : undefined;
  const displayedChange =
    displayed && displayedPrevious ? displayed.closingPrice - displayedPrevious.closingPrice : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: 380,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#69746d',
        fontFamily: 'inherit',
        fontSize: 11,
        attributionLogo: false,
        panes: {
          separatorColor: '#e8ede9',
          separatorHoverColor: '#dce5df',
          enableResize: false,
        },
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: '#f0f3f0' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: {
        borderColor: '#e2e9e4',
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: { borderColor: '#e2e9e4', rightOffset: 2, fixLeftEdge: true },
      handleScroll: { mouseWheel: false, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
      localization: { locale: 'ko-KR' },
    });
    const price = chart.addSeries(LineSeries, {
      color: '#438b6e',
      lineWidth: 2,
      priceFormat: {
        type: 'custom',
        formatter: (value: number) => amount(Math.round(value)),
        minMove: 1,
      },
      lastValueVisible: true,
      priceLineVisible: true,
    });
    const volume = chart.addSeries(
      HistogramSeries,
      {
        color: '#d6e4dc',
        priceFormat: {
          type: 'custom',
          formatter: (value: number) => `${amount(Math.round(value))}t`,
          minMove: 1,
        },
        priceLineVisible: false,
        lastValueVisible: false,
      },
      1,
    );
    volume.priceScale().applyOptions({ scaleMargins: { top: 0.15, bottom: 0.02 } });
    chart.panes()[0].setStretchFactor(3.6);
    chart.panes()[1].setStretchFactor(1);
    chartRef.current = { chart, price, volume };

    const onCrosshairMove = (event: MouseEventParams) => {
      const date = event.time ? chartDate(event.time) : null;
      setHovered(date ? (pricesByDateRef.current.get(date)?.price ?? null) : null);
    };
    chart.subscribeCrosshairMove(onCrosshairMove);
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) chart.applyOptions({ width: entry.contentRect.width });
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.unsubscribeCrosshairMove(onCrosshairMove);
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const series = chartRef.current;
    if (!series) return;

    series.price.setData(
      points.map(({ date, closingPrice }) => ({ time: date, value: closingPrice })),
    );
    series.volume.setData(
      points.map(({ date, volume }, index) => ({
        time: date,
        value: volume,
        color:
          index > 0 && points[index].closingPrice < points[index - 1].closingPrice
            ? '#e2e7e3'
            : '#cbded1',
      })),
    );
    series.chart.timeScale().fitContent();
    setHovered(null);
  }, [points]);

  return (
    <Card className={styles.chartCard}>
      <div className={styles.cardHeading}>
        <div>
          <h2>KRX 배출권 시장 참고 시세</h2>
          <p>KAU 종목별 일별 종가 · 원/tCO₂eq</p>
        </div>
        <select
          value={productCode}
          onChange={(event) => setProductCode(event.target.value as AllowanceProductCode)}
          aria-label="KAU 종목"
        >
          {allowanceProductCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.summary}>
        <div className={styles.priceSummary}>
          <span>최근 예시 종가</span>
          <strong>{latest ? `${amount(latest.closingPrice)}원` : '—'}</strong>
          {latestChange !== null && latestPercent !== null && (
            <small
              className={
                latestChange > 0 ? styles.up : latestChange < 0 ? styles.down : styles.flat
              }
            >
              전 거래일 대비 {latestChange > 0 ? '+' : ''}
              {amount(latestChange)}원 ({latestPercent > 0 ? '+' : ''}
              {latestPercent.toFixed(2)}%)
            </small>
          )}
        </div>
        <div className={styles.periods} aria-label="시세 조회 기간">
          {allowancePeriods.map((value) => (
            <button
              key={value}
              className={period === value ? styles.periodActive : ''}
              onClick={() => setPeriod(value)}
              type="button"
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.chartArea}>
        {points.length > 0 && hovered && displayed ? (
          <div className={styles.chartLegend} aria-live="polite">
            <span>{displayed.date}</span>
            <strong>{amount(displayed.closingPrice)}원</strong>
            <span>거래량 {amount(displayed.volume)}t</span>
            {displayedChange !== null && (
              <span
                className={
                  displayedChange > 0 ? styles.up : displayedChange < 0 ? styles.down : styles.flat
                }
              >
                전 거래일 {displayedChange > 0 ? '+' : ''}
                {amount(displayedChange)}원
              </span>
            )}
          </div>
        ) : points.length ? (
          <div className={styles.chartLegend}>
            <span>차트에 마우스를 올려 날짜별 종가와 거래량을 확인하세요</span>
          </div>
        ) : (
          <EmptyState
            title="표시할 시세 데이터가 없습니다"
            text="선택한 KAU 종목의 예시 데이터가 없습니다."
          />
        )}
        <div
          className={`${styles.chartCanvas} ${points.length ? '' : styles.emptyCanvas}`}
          ref={containerRef}
          aria-label={`${productCode} 가격 및 거래량 차트`}
        />
        {points.length > 0 && <span className={styles.volumeLabel}>거래량</span>}
      </div>

      <div className={styles.source}>
        <strong>시연용 예시 데이터 · 실제 시장 시세가 아닙니다</strong>
        <span>
          출처: {dataset.source} · 최종 기준일: {dataset.asOf} · 차트 제공:{' '}
          <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
            TradingView
          </a>
        </span>
      </div>
    </Card>
  );
}

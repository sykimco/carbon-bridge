import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  ColorType,
  CrosshairMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type Time,
} from "lightweight-charts";

import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import {
  allowancePeriods,
  allowanceProductCodes,
  selectAllowancePrices,
  selectProductPrices,
} from "../../../shared/allowancePriceMock";
import { amount } from "../../../shared/mockData";
import type {
  AllowancePeriod,
  AllowancePrice,
  AllowancePriceDataset,
  AllowanceProductCode,
} from "../../../shared/allowancePriceTypes";

import styles from "./AllowancePriceChart.module.css";

const CHART_HEIGHT = 230;

interface ChartSeries {
  chart: IChartApi;
  price: ISeriesApi<"Area">;
}

interface AllowancePriceChartProps {
  dataset: AllowancePriceDataset;
  isSample: boolean;
}

function chartDate(time: Time): string {
  if (typeof time === "string") return time;
  if (typeof time === "number")
    return new Date(time * 1000).toISOString().slice(0, 10);
  return `${time.year}-${String(time.month).padStart(2, "0")}-${String(time.day).padStart(2, "0")}`;
}

function changeText(change: number): string {
  if (change === 0) return "전일과 같음";
  return `전일보다 ${amount(Math.abs(change))}원 ${change > 0 ? "오름" : "내림"}`;
}

interface AllowancePriceChartProps {
  dataset: AllowancePriceDataset;
}

export function AllowancePriceChart({
  dataset,
  isSample,
}: AllowancePriceChartProps) {
  const [productCode, setProductCode] = useState<AllowanceProductCode>("KAU25");
  const [period, setPeriod] = useState<AllowancePeriod>("3개월");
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

  const displayed = hovered ?? points.at(-1);
  const previous = displayed
    ? pricesByDate.get(displayed.date)?.previous
    : undefined;
  const change =
    displayed && previous
      ? displayed.closingPrice - previous.closingPrice
      : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const rootStyle = getComputedStyle(container);
    const token = (name: string) => rootStyle.getPropertyValue(name).trim();
    const chart = createChart(container, {
      width: container.clientWidth,
      height: CHART_HEIGHT,
      layout: {
        background: {
          type: ColorType.Solid,
          color: token("--color-surface-white"),
        },
        textColor: token("--color-muted"),
        fontFamily: rootStyle.fontFamily,
        fontSize: 13,
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: token("--color-border-subtle") },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: token("--color-border-subtle"),
        fixLeftEdge: true,
      },
      handleScroll: { mouseWheel: false, pressedMouseMove: true },
      handleScale: {
        mouseWheel: false,
        pinch: true,
        axisPressedMouseMove: true,
      },
      localization: { locale: "ko-KR" },
    });
    const price = chart.addSeries(AreaSeries, {
      lineColor: token("--color-accent"),
      topColor: token("--color-accent-soft"),
      bottomColor: token("--color-accent-soft"),
      lineWidth: 2,
      priceFormat: {
        type: "custom",
        formatter: (value: number) => amount(Math.round(value)),
        minMove: 1,
      },
      priceLineVisible: false,
    });
    chartRef.current = { chart, price };

    const onCrosshairMove = (event: MouseEventParams) => {
      const date = event.time ? chartDate(event.time) : null;
      setHovered(
        date ? (pricesByDateRef.current.get(date)?.price ?? null) : null,
      );
    };
    chart.subscribeCrosshairMove(onCrosshairMove);
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0)
        chart.applyOptions({ width: entry.contentRect.width });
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
      points.map(({ date, closingPrice }) => ({
        time: date,
        value: closingPrice,
      })),
    );
    series.chart.timeScale().fitContent();
    setHovered(null);
  }, [points]);

  return (
    <Card>
      <div className={styles.heading}>
        <div className={styles.title}>
          <h2>배출권 시세</h2>
          <span>{isSample ? "예시 데이터" : `기준일 ${dataset.asOf}`}</span>
        </div>
        <div className={styles.controls}>
          <div
            className={styles.periods}
            role="group"
            aria-label="시세 조회 기간"
          >
            {allowancePeriods.map((value) => (
              <button
                key={value}
                type="button"
                className={period === value ? styles.periodActive : ""}
                aria-pressed={period === value}
                onClick={() => setPeriod(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <select
            value={productCode}
            onChange={(event) =>
              setProductCode(event.target.value as AllowanceProductCode)
            }
            aria-label="KAU 종목"
          >
            {allowanceProductCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.body}>
        {displayed ? (
          <p className={styles.price}>
            <strong>{amount(displayed.closingPrice)}원</strong>
            <span>
              {change !== null && `${changeText(change)} · `}
              {displayed.date.replaceAll("-", ".")} 종가
            </span>
          </p>
        ) : (
          <EmptyState
            aria-label={`${productCode} ${period} 종가 차트${isSample ? ", 예시 데이터" : ""}`}
            title="표시할 시세 데이터가 없습니다"
            text={
              isSample
                ? "선택한 KAU 종목의 예시 데이터가 없습니다."
                : "선택한 KAU 종목의 시세 데이터가 없습니다."
            }
          />
        )}
        <div
          className={`${styles.canvas} ${points.length ? "" : styles.emptyCanvas}`}
          ref={containerRef}
          role="img"
          aria-label={`${productCode} ${period} 종가 차트, 예시 데이터`}
        />
      </div>

      <p className={styles.source}>
        {isSample
          ? "시연용 예시 데이터입니다."
          : `시세 출처: ${dataset.source}.`}
        {" 차트 제공: "}
        <a
          href="https://www.tradingview.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          TradingView
        </a>
      </p>
    </Card>
  );
}

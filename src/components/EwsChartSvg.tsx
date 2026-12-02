import React from 'react';
import { Commodity, CommodityMetrics } from '../types/ews';
import {
  computeYAxisBounds,
  formatDateAxis,
  formatRupiahDot,
  sortPricesAsc,
} from '../utils/ewsCalculations';

interface EwsChartSvgProps {
  commodity: Commodity;
  metrics: CommodityMetrics;
}

export const EwsChartSvg: React.FC<EwsChartSvgProps> = ({ commodity, metrics }) => {
  const width = 1180;
  const height = 470;
  const padLeft = 104;
  const padRight = 92;
  const padTop = 22;
  const padBottom = 86;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const sorted = sortPricesAsc(commodity.prices);
  const { min: yMin, max: yMax, step: yStep } = computeYAxisBounds(commodity);
  const ySpan = Math.max(yMax - yMin, 1);

  const valToY = (val: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return padTop + plotH - ((clamped - yMin) / ySpan) * plotH;
  };

  const rawValToYUnclamped = (val: number) => {
    return padTop + plotH - ((val - yMin) / ySpan) * plotH;
  };

  const idxToX = (idx: number, total: number) => {
    if (total <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (total - 1)) * plotW;
  };

  // Compute zone Y boundaries
  const yPlotTop = padTop;
  const yPlotBottom = padTop + plotH;

  let greenTopY = yPlotTop;
  let yellowTopY = yPlotTop;
  let hasYellow = false;
  let hasRed = false;

  if (commodity.hasHap && commodity.hapMax > 0) {
    const waspadaVal = commodity.hapMax * (1 + commodity.waspadaPct / 100);
    const intervensiVal = commodity.hapMax * (1 + commodity.intervensiPct / 100);

    const yWaspada = valToY(waspadaVal);
    const yIntervensi = valToY(intervensiVal);

    greenTopY = yWaspada;
    if (waspadaVal < yMax) {
      hasYellow = true;
      yellowTopY = yIntervensi;
    }
    if (intervensiVal < yMax) {
      hasRed = true;
    }
  }

  // Generate Y-axis ticks
  const yTicks: number[] = [];
  for (let v = yMin; v <= yMax + 0.001; v += yStep) {
    yTicks.push(Math.round(v));
  }

  // Generate X-axis ticks (show ~13 evenly spaced labels matching weekly intervals)
  const xTickIndices: number[] = [];
  if (sorted.length > 0) {
    const targetTicks = Math.min(13, sorted.length);
    const stepIdx = Math.max(1, Math.floor((sorted.length - 1) / Math.max(targetTicks - 1, 1)));
    for (let i = 0; i < sorted.length; i += stepIdx) {
      xTickIndices.push(i);
    }
  }

  // Polyline points
  const points = sorted.map((p, i) => ({
    x: idxToX(i, sorted.length),
    y: rawValToYUnclamped(p.price),
    price: p.price,
    date: p.date,
  }));

  const polylineStr = points.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');

  const hapY =
    commodity.hasHap && commodity.hapMax > 0 && commodity.hapMax >= yMin && commodity.hapMax <= yMax
      ? valToY(commodity.hapMax)
      : null;

  const avgY =
    metrics.averagePrice !== null && metrics.averagePrice >= yMin && metrics.averagePrice <= yMax
      ? valToY(metrics.averagePrice)
      : null;

  // Smart right-side label positioning so latestPrice & averagePrice never overlap
  const lastPt = points.length > 0 ? points[points.length - 1] : null;
  let latestLabelY = lastPt ? Math.max(padTop + 12, Math.min(yPlotBottom - 6, lastPt.y)) : null;
  let avgLabelY = avgY !== null ? Math.max(padTop + 12, Math.min(yPlotBottom - 6, avgY)) : null;

  if (latestLabelY !== null && avgLabelY !== null && Math.abs(latestLabelY - avgLabelY) < 18) {
    if (latestLabelY <= avgLabelY) {
      latestLabelY = Math.max(padTop + 10, latestLabelY - 8);
      avgLabelY = Math.min(yPlotBottom - 4, latestLabelY + 18);
    } else {
      avgLabelY = Math.max(padTop + 10, avgLabelY - 8);
      latestLabelY = Math.min(yPlotBottom - 4, avgLabelY + 18);
    }
  }

  const clipId = `plot-clip-${commodity.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full select-none"
      role="img"
      aria-label={`Grafik Early Detection ${commodity.name}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={padLeft} y={padTop} width={plotW} height={plotH} />
        </clipPath>
      </defs>

      {/* White card background */}
      <rect x="0" y="0" width={width} height={height} fill="#ffffff" />

      {/* Stacked Zone Backgrounds inside plot area */}
      <g clipPath={`url(#${clipId})`}>
        {/* Red zone (Segera Diintervensi) */}
        {hasRed && (
          <rect
            x={padLeft}
            y={yPlotTop}
            width={plotW}
            height={Math.max(0, yellowTopY - yPlotTop)}
            fill="#E52421"
          />
        )}

        {/* Yellow zone (Waspada) */}
        {hasYellow && (
          <rect
            x={padLeft}
            y={hasRed ? yellowTopY : yPlotTop}
            width={plotW}
            height={Math.max(0, greenTopY - (hasRed ? yellowTopY : yPlotTop))}
            fill="#D8DF20"
          />
        )}

        {/* Green zone (Aman) */}
        <rect
          x={padLeft}
          y={greenTopY}
          width={plotW}
          height={Math.max(0, yPlotBottom - greenTopY)}
          fill="#43B02A"
        />

        {/* Crisp white horizontal gridlines */}
        {yTicks.map((tick) => {
          const y = valToY(tick);
          return (
            <line
              key={tick}
              x1={padLeft}
              y1={y}
              x2={padLeft + plotW}
              y2={y}
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeOpacity="0.88"
            />
          );
        })}

        {/* Solid dark blue HAP / HET reference line */}
        {hapY !== null && (
          <line
            x1={padLeft}
            y1={hapY}
            x2={padLeft + plotW}
            y2={hapY}
            stroke="#0F3D6E"
            strokeWidth="2.2"
          />
        )}

        {/* Dashed dark blue average line */}
        {avgY !== null && (
          <line
            x1={padLeft}
            y1={avgY}
            x2={padLeft + plotW}
            y2={avgY}
            stroke="#0F3D6E"
            strokeWidth="1.8"
            strokeDasharray="6 4"
          />
        )}

        {/* Price polyline */}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#111827"
            strokeWidth="2"
            strokeLinejoin="round"
            points={polylineStr}
          />
        )}

        {/* Black diamond markers */}
        {points.map((pt, i) => (
          <polygon
            key={i}
            points={`${pt.x},${pt.y - 4.8} ${pt.x + 4.8},${pt.y} ${pt.x},${pt.y + 4.8} ${pt.x - 4.8},${pt.y}`}
            fill="#111827"
          />
        ))}
      </g>

      {/* Left Y-axis labels */}
      {yTicks.map((tick) => {
        const y = valToY(tick);
        return (
          <text
            key={tick}
            x={padLeft - 12}
            y={y + 4.5}
            textAnchor="end"
            fontSize="15"
            fontWeight="500"
            fill="#1e293b"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatRupiahDot(tick)}
          </text>
        );
      })}

      {/* Bottom X-axis ticks & rotated Indonesian dates */}
      {xTickIndices.map((idx) => {
        const pt = points[idx];
        if (!pt) return null;
        return (
          <g key={idx}>
            <line
              x1={pt.x}
              y1={yPlotBottom}
              x2={pt.x}
              y2={yPlotBottom - 6}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <text
              x={pt.x + 2}
              y={yPlotBottom + 14}
              textAnchor="end"
              fontSize="13.5"
              fontWeight="500"
              fill="#1e293b"
              transform={`rotate(-42 ${pt.x + 2} ${yPlotBottom + 14})`}
            >
              {formatDateAxis(pt.date)}
            </text>
          </g>
        );
      })}

      {/* Right-side numeric callouts */}
      {metrics.latestPrice !== null && latestLabelY !== null && (
        <text
          x={padLeft + plotW + 10}
          y={latestLabelY + 5}
          textAnchor="start"
          fontSize="16"
          fontWeight="700"
          fill="#111827"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {formatRupiahDot(metrics.latestPrice)}
        </text>
      )}

      {metrics.averagePrice !== null && avgLabelY !== null && (
        <text
          x={padLeft + plotW + 10}
          y={avgLabelY + 5}
          textAnchor="start"
          fontSize="15.5"
          fontWeight="600"
          fill="#0369A1"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {formatRupiahDot(metrics.averagePrice)}
        </text>
      )}

      {/* Legend: Garis rata-rata harga */}
      <g transform={`translate(22, ${height - 15})`}>
        <line x1="0" y1="-4" x2="26" y2="-4" stroke="#0F3D6E" strokeWidth="2.2" strokeDasharray="5 3" />
        <text x="34" y="0" fontSize="13.5" fontWeight="500" fill="#1e293b">
          Garis rata-rata harga
        </text>
      </g>
    </svg>
  );
};

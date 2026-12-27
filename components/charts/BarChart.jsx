import React from 'react';
import { chartHeight, chartLabelStyle, finiteValue, labelWidth, useChartWidth } from './chart-layout.js';

export function BarChart({ data, height = 220, width, density = 'regular', color = 'var(--accent)', label = '柱状图', summary, formatValue = String }) {
  const [container, measured] = useChartWidth(width);
  const H = chartHeight(height, 220);
  const points = data.filter(d => d && finiteValue(d.value));
  if (!points.length) return <p className="kai-field-help" role="status">暂无数据</p>;
  const compact = density === 'compact' || measured < 440;
  const number = { ...chartLabelStyle(compact), textAnchor: 'middle' };
  const formatted = points.map(d => formatValue(d.value));
  const widths = points.map((d, i) => Math.max(labelWidth(formatted[i], number.fontSize), labelWidth(d.label, number.fontSize)));
  const widest = Math.max(...widths);
  // Keep both edge labels inside the viewport. Thin the labels, never the data.
  const side = Math.max(12, Math.ceil(widest / 2) + 3);
  const minWidth = 2 * side + 48;
  const W = Math.max(measured, minWidth);
  const hi = Math.max(...points.map(d => d.value), 0), lo = Math.min(...points.map(d => d.value), 0);
  const P = { top: 26, right: side, bottom: lo < 0 ? 44 : 30, left: side };
  const span = hi - lo || 1;
  const iw = W - P.left - P.right, ih = H - P.top - P.bottom;
  const upper = hi === 0 && lo === 0 ? 1 : hi;
  const py = value => P.top + (upper - value) / span * ih;
  const baseline = py(0), step = iw / points.length, bw = Math.min(step * .52, 48);
  // Distribute the visible labels across the full run. Include the last bar
  // whenever at least two labels fit, even when the stride is not a divisor.
  const stride = Math.max(1, Math.ceil(Math.max(compact ? 32 : 40, widest + 8) / step));
  const intervals = Math.floor((points.length - 1) / stride);
  const visible = new Set([0]);
  for (let i = 1; i <= intervals; i++) visible.add(Math.round(i * (points.length - 1) / intervals));
  return <figure ref={container} style={{ margin: 0, width: '100%', minWidth: 0, overflowX: 'auto' }}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth, height: H, display: 'block' }} role="img" aria-label={label}>
      <title>{label}</title>
      <line x1={P.left} x2={W - P.right} y1={baseline} y2={baseline} stroke="var(--border-1)" strokeWidth="1" />
      {points.map((d, i) => {
        const y = py(d.value), bh = Math.abs(y - baseline), x = P.left + i * step + (step - bw) / 2;
        return <g key={i}>
          <title>{`${d.label}: ${formatted[i]}`}</title>
          <rect x={x} y={Math.min(y, baseline)} width={bw} height={bh} fill={color} />
          {visible.has(i) ? <>
            <text x={x + bw / 2} y={d.value >= 0 ? y - 7 : y + 15} fill="var(--text-2)" style={number}>{formatted[i]}</text>
            <text x={x + bw / 2} y={H - 8} fill="var(--text-3)" style={number}>{d.label}</text>
          </> : null}
        </g>;
      })}
    </svg>
    {summary ? <figcaption className="kai-caption">{summary}</figcaption> : null}
  </figure>;
}

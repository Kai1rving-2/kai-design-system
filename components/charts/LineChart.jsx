import React from 'react';
import { chartHeight, chartLabelStyle, finiteValue, labelWidth, useChartWidth } from './chart-layout.js';

export function LineChart({ data, labels, height = 240, width, density = 'regular', area = true, annotation, color = 'var(--accent)', label = '折线图', summary, formatValue = value => String(Math.abs(value) >= 100 ? Math.round(value) : Number(value.toFixed(1))) }) {
  const [container, measured] = useChartWidth(width);
  const H = chartHeight(height, 240);
  const values = data.map(d => typeof d === 'number' ? d : d?.value);
  const available = values.filter(finiteValue);
  if (!available.length) return <p className="kai-field-help" role="status">暂无数据</p>;

  const compact = density === 'compact' || measured < 440;
  const number = chartLabelStyle(compact);
  const min = Math.min(...available), max = Math.max(...available);
  const ticks = (min === max ? [min] : [min, (min + max) / 2, max])
    .map(value => ({ value, text: formatValue(value) }));
  const lastIndex = values.findLastIndex(finiteValue);
  const lastText = formatValue(values[lastIndex]);
  const validAnnotation = annotation && Number.isInteger(annotation.index) && annotation.index >= 0 && annotation.index < values.length;

  // Reserve one shared, right-aligned column for the scale and latest value.
  const numberWidth = text => labelWidth(text, number.fontSize);
  const column = Math.max(numberWidth(lastText), ...ticks.map(t => numberWidth(t.text)));
  const P = { top: 28, right: Math.max(compact ? 54 : 76, column + 12), bottom: 30, left: 16 };
  const datesWidth = labels?.length ? numberWidth(labels[0]) + (labels.length > 1 ? numberWidth(labels.at(-1)) + 8 : 0) : 0;
  const noteWidth = validAnnotation ? labelWidth(annotation.label, 12) : 0;
  const minWidth = Math.max(P.left + 48 + P.right, P.left + Math.max(datesWidth, noteWidth) + 4);
  const W = Math.max(measured, minWidth);
  const pad = (max - min) * .08 || Math.abs(max) * .08 || 1;
  const lo = min - pad, hi = max + pad, span = hi - lo;
  const iw = W - P.left - P.right, ih = H - P.top - P.bottom;
  const px = i => P.left + (values.length === 1 ? iw / 2 : i / (values.length - 1) * iw);
  const py = v => P.top + ih - (v - lo) / span * ih;
  const segments = [];
  values.forEach((value, i) => {
    if (!finiteValue(value)) return;
    if (i === 0 || !finiteValue(values[i - 1])) segments.push([]);
    segments.at(-1).push([px(i), py(value)]);
  });
  const lineOf = points => points.map((p,i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const lastY = py(values[lastIndex]);
  const labelGap = number.fontSize + 4;
  const endStyle = { ...number, textAnchor: 'end' };

  return <figure ref={container} style={{ margin: 0, width: '100%', minWidth: 0, overflowX: 'auto' }}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth, height: H, display: 'block' }} role="img" aria-label={label}>
      <title>{label}</title>
      {ticks.map(({ value, text }, i) => {
        const y = py(value);
        const showTick = Math.abs(y - lastY) >= labelGap && (i !== 1 || Math.abs(y - py(min)) >= labelGap);
        return <g key={i}>
          <line x1={P.left} x2={W - P.right} y1={y} y2={y} stroke="var(--border-1)" strokeWidth="1" />
          {showTick ? <text x={W - 4} y={y + 4} fill="var(--text-3)" style={endStyle}>{text}</text> : null}
        </g>;
      })}
      {validAnnotation ? <g>
        <line x1={px(annotation.index)} x2={px(annotation.index)} y1={P.top} y2={P.top + ih} stroke="var(--border-2)" />
        <text x={Math.min(px(annotation.index) + 6, W - noteWidth - 4)} y={P.top - 9} fill="var(--text-2)" style={{ fontFamily: 'var(--font-ui)', fontSize: 12 }}>{annotation.label}</text>
      </g> : null}
      {segments.map((points,i) => <g key={i}>
        {area && points.length > 1 ? <path d={`${lineOf(points)} L${points.at(-1)[0]} ${P.top + ih} L${points[0][0]} ${P.top + ih} Z`} fill={color} opacity=".1" /> : null}
        <path d={lineOf(points)} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {points.length === 1 ? <circle cx={points[0][0]} cy={points[0][1]} r="3" fill={color} /> : null}
      </g>)}
      <circle cx={px(lastIndex)} cy={lastY} r="3" fill={color} />
      <text x={W - 4} y={lastY + 4} fill="var(--text-1)" style={{ ...endStyle, fontWeight: 'var(--weight-emphasis)' }}>{lastText}</text>
      {labels?.length ? <g>
        <text x={P.left} y={H - 8} fill="var(--text-3)" style={number}>{labels[0]}</text>
        {labels.length > 1 ? <text x={W - 4} y={H - 8} fill="var(--text-3)" style={endStyle}>{labels.at(-1)}</text> : null}
      </g> : null}
    </svg>
    {summary ? <figcaption className="kai-caption">{summary}</figcaption> : null}
  </figure>;
}

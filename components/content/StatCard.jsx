import React from 'react';

// Earlier examples passed plain numbers as strings. Formatted amounts and
// numeric-looking names can choose their role explicitly with numeric.
function isNumber(value) {
  return typeof value === 'number' ||
    (typeof value === 'string' && /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value.trim()));
}
export function StatCard({ label, value, sub, delta, numeric = isNumber(value) }) {
  return (
    <div className="kai-stat-card">
      <div>
        <div className="kai-stat-label">{label}</div>
        <div className={numeric ? 'kai-stat-value kai-stat-value--number' : 'kai-stat-value'}>
          {value}
          {sub ? <sub>{sub}</sub> : null}
        </div>
      </div>
      {delta ? <div className="kai-stat-delta">{delta}</div> : null}
    </div>
  );
}

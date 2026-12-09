import React from 'react';
import { Icon } from '../core/Icon.jsx';

/** Keeps a live feed pinned only while its reader is already near the end. */
export function StreamViewport({ children, updateKey, height = 320, label = '动态内容', jumpLabel = '查看最新内容', className = '' }) {
  const viewport = React.useRef(null);
  const pinned = React.useRef(true);
  const [showJump, setShowJump] = React.useState(false);
  const [edges, setEdges] = React.useState({ top: false, bottom: false });

  const syncScrollState = React.useCallback((follow = false) => {
    const node = viewport.current;
    if (!node) return;
    const overflowing = node.scrollHeight > node.clientHeight;
    if (overflowing && follow && pinned.current) node.scrollTop = node.scrollHeight;
    const remaining = node.scrollHeight - node.clientHeight - node.scrollTop;
    const bottomTolerance = follow ? 1 : 40;
    pinned.current = !overflowing || remaining <= bottomTolerance;
    setShowJump(!pinned.current);
    setEdges({ top: overflowing && node.scrollTop > 1, bottom: overflowing && remaining > 1 });
  }, []);
  const toLatest = React.useCallback(() => {
    pinned.current = true;
    syncScrollState(true);
  }, [syncScrollState]);

  React.useLayoutEffect(() => {
    syncScrollState(true);
  }, [updateKey, syncScrollState]);

  React.useEffect(() => {
    const node = viewport.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => syncScrollState(true));
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [syncScrollState]);

  return <div className={`kai-stream ${className}`.trim()}>
    <div ref={viewport} className="kai-stream-viewport" role="region" aria-label={label} tabIndex={0}
      data-fade-top={edges.top} data-fade-bottom={edges.bottom}
      style={{ height }} onScroll={() => syncScrollState()}>
      <div className="kai-stream-content">{children}</div>
    </div>
    {showJump ? <button type="button" className="kai-stream-jump" onClick={toLatest}>{jumpLabel} <Icon name="arrowDown" size={16} /></button> : null}
  </div>;
}

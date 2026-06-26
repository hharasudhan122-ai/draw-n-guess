import { useEffect, useRef, useState } from 'react';

interface Props {
  durationMs: number;
  resetKey: number | string;
  onExpire?: () => void;
}

export function TimerBar({ durationMs, resetKey, onExpire }: Props) {
  const [remaining, setRemaining] = useState(durationMs);
  const startRef = useRef(Date.now());
  const rafRef   = useRef<number>(0);
  const firedRef = useRef(false);

  useEffect(() => {
    startRef.current = Date.now();
    firedRef.current = false;
    setRemaining(durationMs);

    function tick() {
      const elapsed = Date.now() - startRef.current;
      const left = Math.max(0, durationMs - elapsed);
      setRemaining(left);
      if (left === 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire?.();
        return;
      }
      if (left > 0) rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, durationMs]);

  const pct  = remaining / durationMs;
  const secs = Math.ceil(remaining / 1000);
  const isLow = pct < 0.25;
  const isMid = pct < 0.5 && !isLow;

  const fillColor = isLow ? 'var(--coral)' : isMid ? 'var(--sun-dark)' : 'var(--lime)';

  return (
    <div className="timerbar-wrap">
      <div className="timerbar-track">
        <div
          className={`timerbar-fill ${isLow ? 'timerbar-fill--pulse' : ''}`}
          style={{ width: `${pct * 100}%`, background: fillColor }}
        />
      </div>
      <span className={`timerbar-label ${isLow ? 'timerbar-label--low' : ''}`}>
        ⏱️ {secs}s
      </span>
      <style>{`
        .timerbar-wrap {
          display: flex;
          align-items: center;
          gap: var(--space-3);
          background: white;
          border: 2.5px solid var(--ink);
          border-radius: var(--radius-sm);
          padding: 6px 12px;
          box-shadow: var(--shadow-btn);
        }
        .timerbar-track {
          flex: 1;
          height: 16px;
          background: #EEE;
          border-radius: 999px;
          overflow: hidden;
          border: 2px solid var(--ink);
        }
        .timerbar-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.15s linear, background 0.4s;
        }
        .timerbar-fill--pulse {
          animation: timer-pulse 0.6s ease-in-out infinite alternate;
        }
        @keyframes timer-pulse {
          from { opacity: 1; }
          to   { opacity: 0.6; }
        }
        .timerbar-label {
          font-weight: 900;
          font-size: 15px;
          color: var(--ink);
          min-width: 52px;
          text-align: right;
          font-family: var(--font-body);
        }
        .timerbar-label--low { color: var(--coral); animation: timer-pulse 0.5s ease-in-out infinite alternate; }
      `}</style>
    </div>
  );
}

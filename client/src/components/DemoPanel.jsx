import { useState } from 'react';
import { api } from '../api';
import { useUser } from '../context/UserContext';

export default function DemoPanel({ onAfterChange }) {
  const { summary, refresh, resetLocal } = useUser();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const act = async (fn, { logout = false } = {}) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      if (logout) {
        resetLocal();
      } else {
        await refresh();
      }
      onAfterChange?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="demo-fab" onClick={() => setOpen((o) => !o)} aria-label="Demo controls">
        🛠
      </button>
      {open && (
        <div className="demo-drawer">
          <div className="demo-title">
            Demo controls
            {summary && (
              <span className="demo-date">
                Day {summary.dayNumber} · {summary.virtualDate}
              </span>
            )}
          </div>
          <button disabled={busy} onClick={() => resetLocal()}>
            👤 Switch user (log out)
          </button>
          <button disabled={busy} onClick={() => act(() => api.demoAdvance(1))}>
            ⏭ Next day
          </button>
          <button disabled={busy} onClick={() => act(() => api.demoAdvance(2))}>
            ⏩ Skip 2 days (force reset)
          </button>
          <button
            className="danger"
            disabled={busy}
            onClick={() => {
              if (confirm('Wipe all demo data and start over?')) {
                act(() => api.demoReset(), { logout: true });
              }
            }}
          >
            ♻ Reset demo
          </button>
        </div>
      )}
    </>
  );
}

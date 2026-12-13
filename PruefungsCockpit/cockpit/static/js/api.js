// API client + live refresh.
import { useEffect, useState, useCallback, useRef } from 'preact/hooks';

export async function api(name, args = {}) {
  const r = await fetch(`/api/ops/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (r.status === 401) { location.href = '/login'; throw new Error('Nicht angemeldet'); }
  const data = await r.json().catch(() => ({ error: 'Ungültige Antwort vom Server' }));
  if (!r.ok || data.error) throw new Error(data.error || `Fehler ${r.status}`);
  return data.result;
}

// --- live version: refetch everything when data changes (UI, CLI or Claude) ---
let version = null;
const listeners = new Set();
export function onDataChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function bump() { listeners.forEach((fn) => fn()); }

async function poll() {
  if (document.visibilityState === 'visible') {
    try {
      const { version: v } = await api('system.version');
      if (version !== null && v !== version) bump();
      version = v;
    } catch { /* server restarting */ }
  }
  setTimeout(poll, 2500);
}
poll();
addEventListener('unhandledrejection', (ev) => ev.reason?.handled && ev.preventDefault());

/** Loads an operation's result and reloads it whenever data changes. */
export function useOp(name, args = {}, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const key = JSON.stringify(args);
  const seq = useRef(0);
  const load = useCallback(async () => {
    const my = ++seq.current;
    try {
      const data = await api(name, args);
      if (my === seq.current) setState({ data, error: null, loading: false });
    } catch (e) {
      if (my === seq.current) setState((s) => ({ ...s, error: e.message, loading: false }));
    }
  }, [name, key]);
  useEffect(() => { load(); return onDataChange(load); }, [load, ...deps]);
  return { ...state, reload: load };
}

/** Runs a write operation, shows a toast with undo, and triggers refresh. */
export async function act(name, args, { toast: msg, undo = true } = {}) {
  try {
    const res = await api(name, args);
    bump();
    if (msg) window.__toast?.(msg, undo ? async () => { await api('system.undo'); bump(); } : null);
    return res;
  } catch (e) {
    window.__toast?.(e.message, null, true);
    e.handled = true; // already shown to the user
    throw e;
  }
}

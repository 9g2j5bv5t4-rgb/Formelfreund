// Shared UI pieces.
import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import htm from 'htm';

export const html = htm.bind(h);

// ---------- icons (1.7px strokes, SF-Symbols-like) ----------
const P = {
  home: 'M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z',
  calendar: 'M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM4 10h16M8.5 3v4M15.5 3v4',
  books: 'M5 4.5h3.5v15H5zM10.5 4.5H14v15h-3.5zM15.6 5.4l3.2-.9 3.2 14.3-3.2.9z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeoff: 'M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.3 6.9C3.9 8.6 2.5 12 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
  split: 'M4 5.5h16v13H4zM12 5.5v13',
  x: 'M6 6l12 12M18 6L6 18',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  refresh: 'M20 11a8 8 0 0 0-14.6-4.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.6 4.5M20 20v-4.5h-4.5',
  zoomin: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8M10.5 8v5M8 10.5h5',
  zoomout: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8M8 10.5h5',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  upload: 'M12 16V4M7 9l5-5 5 5M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z',
  open: 'M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
};
export function Icon({ name, size }) {
  return html`<svg viewBox="0 0 24 24" width=${size} height=${size} fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[name] || ''} /></svg>`;
}

// ---------- dates ----------
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayISO = () => iso(new Date());
export const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const fmt = (opts) => new Intl.DateTimeFormat('de-CH', opts);
export const fmtLong = (s) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(parseISO(s));
export const fmtShort = (s) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(parseISO(s));
export const fmtDM = (s) => fmt({ day: 'numeric', month: 'short' }).format(parseISO(s));
export const fmtMonth = (d) => fmt({ month: 'long', year: 'numeric' }).format(d);
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const toHHMM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const hours = (min) => {
  const h = min / 60;
  return (Math.round(h * 10) / 10).toLocaleString('de-CH') + ' h';
};

// ---------- small components ----------
export function Check({ on, onClick, label }) {
  return html`<button class="check ${on ? 'on' : ''}" onClick=${(e) => { e.stopPropagation(); onClick?.(); }}
    aria-label=${label || (on ? 'Als offen markieren' : 'Als erledigt markieren')} aria-pressed=${!!on}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
  </button>`;
}

export function Bar({ value, max, color, thick, label }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return html`<div class="bar ${thick ? 'thick' : ''}" style=${color ? `--c:${color}` : ''} role="progressbar"
    aria-valuemin="0" aria-valuemax=${max} aria-valuenow=${value} aria-label=${label}><i style="width:${pct}%"></i></div>`;
}

export function Seg({ options, value, onChange }) {
  return html`<div class="seg" role="radiogroup">
    ${options.map(([v, l]) => html`<button role="radio" aria-checked=${v === value} class=${v === value ? 'on' : ''}
      onClick=${() => onChange(v)}>${l}</button>`)}
  </div>`;
}

/** Text with $...$ / $$...$$ rendered by KaTeX. */
export function Tex({ text, tag = 'span', class: cls }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text || '';
    const run = () => window.renderMathInElement?.(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true },
      ],
      throwOnError: false,
    });
    if (window.renderMathInElement) run(); else window.addEventListener('load', run, { once: true });
  }, [text]);
  return h(tag, { ref, class: cls });
}

export function Modal({ title, onClose, children, actions, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return html`<div class="overlay" onClick=${(e) => e.target === e.currentTarget && onClose?.()}>
    <div class="modal" role="dialog" aria-modal="true" aria-label=${title} style=${wide ? 'width:min(760px,100%)' : ''}>
      <h2>${title}</h2>
      ${children}
      ${actions && html`<div class="modal-actions">${actions}</div>`}
    </div>
  </div>`;
}

export function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    window.__toast = (msg, undo, err) => {
      const id = Math.random();
      setItems((xs) => [...xs.slice(-2), { id, msg, undo, err }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), err ? 6000 : 4500);
    };
  }, []);
  return html`<div class="toasts" role="status" aria-live="polite">
    ${items.map((t) => html`<div class="toast ${t.err ? 'err' : ''}" key=${t.id}>
      <span>${t.msg}</span>
      ${t.undo && html`<button class="btn sm" onClick=${() => { t.undo(); setItems((xs) => xs.filter((x) => x.id !== t.id)); }}>
        <${Icon} name="undo" /> Rückgängig</button>`}
      ${!t.undo && html`<span style="width:8px"></span>`}
    </div>`)}
  </div>`;
}

export const greeting = () => {
  const hr = new Date().getHours();
  return hr < 5 ? 'Gute Nacht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Guten Tag' : 'Guten Abend';
};

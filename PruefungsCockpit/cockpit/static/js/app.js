// App shell: navigation (sidebar on wide screens, tab bar on narrow ones) and routing.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { html, Icon, Toasts } from './ui.js';
import { useOp } from './api.js';
import { AppCtx, Link } from './store.js';
import { Dashboard } from './views/dashboard.js';
import { Planner } from './views/planner.js';
import { Library } from './views/library.js';
import { Settings } from './views/settings.js';

const NAV = [
  { path: '/', label: 'Übersicht', short: 'Übersicht', icon: 'home' },
  { path: '/planer', label: 'Planer', short: 'Planer', icon: 'calendar' },
  { path: '/bibliothek', label: 'Bibliothek', short: 'Bibliothek', icon: 'books' },
  { path: '/einstellungen', label: 'Einstellungen', short: 'Mehr', icon: 'gear' },
];

function useRoute() {
  const [loc, setLoc] = useState(location.pathname + location.search);
  useEffect(() => {
    const f = () => { setLoc(location.pathname + location.search); document.querySelector('.main')?.scrollTo(0, 0); };
    addEventListener('popstate', f);
    return () => removeEventListener('popstate', f);
  }, []);
  return loc;
}

function App() {
  const loc = useRoute();
  const path = loc.split('?')[0];
  const params = new URLSearchParams(loc.split('?')[1] || '');
  const courses = useOp('courses.list');
  const meta = useOp('planner.meta');
  const kinds = useOp('library.kinds');
  const ctx = { courses: courses.data || [], meta: meta.data || { activities: {}, day_kinds: {} }, kinds: kinds.data || {} };
  const active = (p) => (p === '/' ? path === '/' : path.startsWith(p));

  let view;
  if (path.startsWith('/planer')) view = html`<${Planner} params=${params} />`;
  else if (path.startsWith('/bibliothek')) view = html`<${Library} path=${path} params=${params} />`;
  else if (path.startsWith('/einstellungen')) view = html`<${Settings} />`;
  else view = html`<${Dashboard} />`;

  return html`<${AppCtx.Provider} value=${ctx}>
    <div class="shell">
      <nav class="side" aria-label="Hauptnavigation">
        <div class="brand"><span class="brand-mark"></span>Prüfungs-Cockpit</div>
        ${NAV.map((n) => html`<${Link} href=${n.path} class="nav-item ${active(n.path) ? 'active' : ''}"
          aria-current=${active(n.path) ? 'page' : undefined}><${Icon} name=${n.icon} />${n.label}<//>`)}
        <div class="side-foot">
          ${ctx.courses.map((c) => html`<div class="row" style="--c:${c.color}"><span class="dot"></span>${c.short}</div>`)}
        </div>
      </nav>
      <main class="main">${courses.data ? view : null}</main>
      <nav class="tabbar" aria-label="Hauptnavigation">
        ${NAV.map((n) => html`<${Link} href=${n.path} class=${active(n.path) ? 'active' : ''}><${Icon} name=${n.icon} />${n.short}<//>`)}
      </nav>
    </div>
    <${Toasts} />
  <//>`;
}

render(html`<${App} />`, document.getElementById('app'));

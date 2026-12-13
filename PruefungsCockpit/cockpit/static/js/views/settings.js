// Settings: exams, materials folder, devices, Claude, backups, history.
import { useState } from 'preact/hooks';
import { html, Icon } from '../ui.js';
import { useOp, act } from '../api.js';
import { useApp } from '../store.js';

function Section({ title, sub, children }) {
  return html`<section class="card" style="margin-bottom:16px">
    <div class="card-head" style="align-items:flex-start;flex-direction:column;gap:4px"><h2>${title}</h2>${sub && html`<span class="small muted">${sub}</span>`}</div>
    ${children}
  </section>`;
}

function CourseRow({ c }) {
  const save = (k) => (e) => e.target.value !== String(c[k] ?? '') && act('courses.update', { id: c.id, [k]: e.target.value }, { toast: `${c.short} gespeichert` });
  return html`<div style="--c:${c.color};padding:14px 0;border-bottom:1px solid var(--line)">
    <div class="row" style="margin-bottom:10px"><span class="dot"></span><b>${c.name}</b></div>
    <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">
      <label class="field">Kürzel<input class="input" defaultValue=${c.short} onBlur=${save('short')} /></label>
      <label class="field">Prüfung<input class="input" type="date" defaultValue=${c.exam_date} onChange=${save('exam_date')} /></label>
      <label class="field">Beginn<input class="input" type="time" defaultValue=${c.exam_start} onChange=${save('exam_start')} /></label>
      <label class="field">Ende<input class="input" type="time" defaultValue=${c.exam_end} onChange=${save('exam_end')} /></label>
      <label class="field">Farbe<input class="input" type="color" style="padding:3px;height:38px" defaultValue=${c.color} onChange=${(e) => act('courses.update', { id: c.id, color: e.target.value.toUpperCase() })} /></label>
      <label class="field" style="grid-column:span 2">Ordner im Materialordner<input class="input" defaultValue=${c.folder} onBlur=${save('folder')} /></label>
      <label class="field full">Aufbau und Hilfsmittel<textarea class="input" defaultValue=${c.exam_info} onBlur=${save('exam_info')}></textarea></label>
    </div>
  </div>`;
}

export function Settings() {
  const { courses, kinds } = useApp();
  const s = useOp('system.settings');
  const st = useOp('library.status');
  const hist = useOp('system.history', { limit: 40 });
  const [showToken, setShowToken] = useState(false);
  if (!s.data) return html`<div class="page"></div>`;
  const cfg = s.data;
  const status = st.data;
  const ipadUrl = `${cfg.lan_url}?token=${cfg.access_token}`;
  const saveCfg = (k) => (e) => e.target.value !== String(cfg[k]) && act('system.update_settings', { [k]: e.target.value }, { toast: 'Gespeichert', undo: false });
  const counts = {};
  for (const r of status?.counts || []) counts[r.kind] = (counts[r.kind] || 0) + r.n;

  return html`<div class="page fade-in" style="max-width:980px">
    <div class="page-head"><div><div class="eyebrow">Prüfungs-Cockpit</div><h1>Einstellungen</h1></div></div>

    <${Section} title="Prüfungen" sub="Datum, Zeiten und Aufbau der vier Prüfungen.">
      ${courses.map((c) => html`<${CourseRow} c=${c} key=${c.id + c.exam_date + c.color} />`)}
    <//>

    <${Section} title="Materialordner" sub="Wird nur gelesen. Originale werden nie verändert, verschoben oder umbenannt.">
      <div class="form-grid">
        <label class="field full">Pfad<input class="input" defaultValue=${cfg.materials_root} onBlur=${saveCfg('materials_root')} /></label>
      </div>
      <div class="row wrap" style="margin-top:12px">
        <span class="tag ${status?.materials_root_exists ? '' : 'c'}" style="--c:var(--danger)">${status?.materials_root_exists ? 'Ordner gefunden' : 'Ordner nicht gefunden'}</span>
        ${Object.entries(counts).map(([k, n]) => html`<span class="tag">${kinds[k] || k}: ${n}</span>`)}
        <span class="spacer"></span>
        <button class="btn sm" onClick=${() => act('library.reindex', { full: true }, { toast: 'Vollständige Indexierung gestartet', undo: false })}><${Icon} name="refresh" /> Komplett neu indexieren</button>
      </div>
      ${status?.status?.result?.errors?.length > 0 && html`<pre class="code" style="margin-top:12px">${status.status.result.errors.join('\n')}</pre>`}
    <//>

    <${Section} title="iPad und andere Geräte" sub="Der Mac ist der Server. Im selben WLAN diese Adresse öffnen, dann „Zum Home-Bildschirm“.">
      <div class="stack">
        <div class="row wrap"><code>${showToken ? ipadUrl : cfg.lan_url + '?token=••••••'}</code>
          <button class="btn sm ghost" onClick=${() => setShowToken(!showToken)}>${showToken ? 'Verbergen' : 'Anzeigen'}</button>
          <button class="btn sm ghost" onClick=${() => { navigator.clipboard?.writeText(ipadUrl); window.__toast?.('Kopiert'); }}>Kopieren</button>
          <button class="btn sm ghost danger" onClick=${() => act('system.update_settings', { regenerate_token: true }, { toast: 'Neuer Zugangscode erstellt', undo: false })}>Neuer Code</button>
        </div>
        <label class="field" style="max-width:320px">Name in der Begrüßung<input class="input" defaultValue=${cfg.display_name} onBlur=${saveCfg('display_name')} /></label>
      </div>
    <//>

    <${Section} title="Claude" sub="Claude kann alles im Cockpit lesen und ändern. Jede Änderung steht unten im Verlauf und lässt sich rückgängig machen.">
      <p class="small muted" style="margin-top:0">Einmalig im Terminal auf dem Mac ausführen (Pfad zum Projektordner anpassen):</p>
      <pre class="code">claude mcp add cockpit --scope user -- uv run --directory "${cfg.project_dir}" cockpit mcp</pre>
      <p class="small muted">Danach kennt Claude Code ${cfg.op_count} Werkzeuge, z. B. <code>planner_free_day</code>, <code>library_search</code>, <code>system_undo</code>.
        Ohne MCP geht es auch über <code>cockpit call …</code> oder die HTTP-Schnittstelle (<a href="/api/docs" target="_blank">/api/docs</a>).</p>
    <//>

    <${Section} title="Backups" sub="Täglich automatisch, solange das Cockpit läuft. Die Datenbank selbst liegt lokal, nicht in iCloud.">
      <div class="form-grid">
        <label class="field full">Backup-Ordner<input class="input" defaultValue=${cfg.backup_dir} onBlur=${saveCfg('backup_dir')} /></label>
      </div>
      <div class="row wrap" style="margin-top:12px">
        <span class="small muted">Letztes Backup: ${cfg.last_backup ? cfg.last_backup.replace('T', ', ') : 'noch keins'}</span>
        <span class="spacer"></span>
        <button class="btn sm" onClick=${() => act('system.backup', {}, { toast: 'Backup geschrieben', undo: false }).then(() => s.reload())}>Jetzt sichern</button>
      </div>
      <p class="tiny faint">Datenbank: ${cfg.db_path}</p>
    <//>

    <${Section} title="Verlauf" sub="Alle Änderungen, egal ob von dir, über die Kommandozeile oder von Claude.">
      ${(hist.data || []).length === 0 && html`<div class="empty">Noch keine Änderungen.</div>`}
      ${(hist.data || []).map((h) => html`<div class="history-row ${h.undone ? 'undone' : ''}" key=${h.batch}>
        <span class="actor ${h.actor}">${{ app: 'Du', claude: 'Claude', cli: 'CLI', system: 'System' }[h.actor] || h.actor}</span>
        <span style="flex:1;min-width:0">${h.summary || 'Änderung'}</span>
        <span class="tiny faint tnum">${h.ts.slice(5, 16).replace(' ', ', ')}</span>
        ${!h.undone && html`<button class="btn sm ghost" onClick=${() => act('system.undo', { batch: h.batch }, { toast: 'Rückgängig gemacht', undo: false })}><${Icon} name="undo" /></button>`}
      </div>`)}
    <//>
  </div>`;
}

// Library: file list / full-text search on the left, viewer with task | solution split on the right.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { html, Icon, Modal } from '../ui.js';
import { useOp, act, api, bump } from '../api.js';
import { useApp, courseOf, navigate, fileURL } from '../store.js';
import { FileView } from '../pdfview.js';

const KIND_ORDER = ['script', 'slides', 'notes', 'exercise', 'own_solution', 'solution', 'feedback', 'tutorial', 'exam',
  'exam_solution', 'cheatsheet', 'other'];
const ANSWER = new Set(['solution', 'exam_solution', 'own_solution', 'feedback']);
const SHORT = { script: 'SKR', slides: 'VL', notes: 'MIT', exercise: 'ÜB', own_solution: 'EIG', solution: 'LÖS', feedback: 'FB',
  tutorial: 'ÜS', exam: 'KL', exam_solution: 'KLL', cheatsheet: 'SPZ', other: (f) => f.ext.toUpperCase().slice(0, 3) };

function badge(f) { const s = SHORT[f.kind]; return typeof s === 'function' ? s(f) : s; }

function fileSub(f, kinds) {
  const bits = [kinds[f.kind] || f.kind];
  if (f.week != null) bits.push(`Woche ${f.week}`);
  if (f.sheet != null) bits.push(`Blatt ${f.sheet}`);
  if (f.semester || f.year) bits.push(`${f.semester || ''}${f.year ? ' ' + f.year : ''}`.trim());
  if (f.pages) bits.push(`${f.pages} S.`);
  if (f.origin === 'app') bits.push('hinzugefügt');
  return bits.join(' · ');
}

function Snippet({ text }) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return html`<div class="snippet">${parts.map((p) => p.startsWith('[[') ? html`<mark>${p.slice(2, -2)}</mark>` : p)}</div>`;
}

// ---------------- dialogs ----------------
function MetaModal({ file, onClose }) {
  const { courses, kinds } = useApp();
  const [f, setF] = useState({ kind: file.kind, course_id: file.course_id || '', week: file.week ?? '', sheet: file.sheet ?? '',
    year: file.year ?? '', semester: file.semester || '', title: file.title || '', tags: (file.tags || []).join(', ') });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (v) => (v === '' || v == null ? undefined : Number(v));
  const save = async () => {
    await act('library.update_file', {
      id: file.id, kind: f.kind, course_id: f.course_id || undefined, week: num(f.week), sheet: num(f.sheet), year: num(f.year),
      semester: f.semester || undefined, title: f.title || undefined,
      tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }, { toast: 'Metadaten gespeichert' });
    onClose();
  };
  return html`<${Modal} title="Metadaten" onClose=${onClose} actions=${html`
    <button class="btn ${file.hidden ? '' : 'danger'}" onClick=${async () => { await act('library.update_file', { id: file.id, hidden: !file.hidden }, { toast: file.hidden ? 'Wieder sichtbar' : 'Ausgeblendet' }); onClose(); }}>
      ${file.hidden ? 'Einblenden' : 'Ausblenden'}</button>
    ${file.origin === 'app' && html`<button class="btn danger" onClick=${async () => { await act('library.delete_file', { id: file.id }, { toast: 'Datei gelöscht', undo: false }); onClose(); navigate('/bibliothek'); }}>Löschen</button>`}
    <span class="spacer"></span>
    <button class="btn" onClick=${onClose}>Abbrechen</button>
    <button class="btn primary" onClick=${save}>Speichern</button>`}>
    <p class="small faint" style="margin-top:-8px">Nur die Einordnung in der App ändert sich. Die Originaldatei bleibt unberührt.</p>
    <div class="form-grid">
      <label class="field">Art<select class="input" value=${f.kind} onChange=${set('kind')}>
        ${Object.entries(kinds).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select></label>
      <label class="field">Fach<select class="input" value=${f.course_id} onChange=${set('course_id')}>
        <option value="">—</option>${courses.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      <label class="field">Woche<input class="input" type="number" value=${f.week} onInput=${set('week')} /></label>
      <label class="field">Blatt<input class="input" type="number" value=${f.sheet} onInput=${set('sheet')} /></label>
      <label class="field">Jahr<input class="input" type="number" value=${f.year} onInput=${set('year')} /></label>
      <label class="field">Semester<select class="input" value=${f.semester} onChange=${set('semester')}>
        <option value="">—</option><option>HS</option><option>FS</option></select></label>
      <label class="field full">Titel<input class="input" value=${f.title} onInput=${set('title')} /></label>
      <label class="field full">Themen-Tags (durch Komma getrennt)<input class="input" value=${f.tags} onInput=${set('tags')} placeholder="z. B. Rekurrenzen, Master-Theorem" /></label>
    </div>
    <p class="tiny faint" style="margin-top:14px">${file.rel_path}</p>
  <//>`;
}

function LinkModal({ file, onClose }) {
  const { kinds } = useApp();
  const { data } = useOp('library.list_files', { course_id: file.course_id });
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('solution');
  const list = (data || []).filter((f) => f.id !== file.id && f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 80);
  return html`<${Modal} title="Lösung verknüpfen" onClose=${onClose} wide>
    <div class="row" style="margin-bottom:12px">
      <input class="input" placeholder="Datei suchen" value=${q} onInput=${(e) => setQ(e.target.value)} autofocus />
      <select class="input" style="width:200px" value=${kind} onChange=${(e) => setKind(e.target.value)}>
        <option value="solution">Musterlösung</option><option value="own_solution">Eigene Lösung</option>
        <option value="feedback">Feedback</option><option value="related">Verwandt</option></select>
    </div>
    <div style="max-height:50vh;overflow:auto">
      ${list.map((f) => html`<div class="file-row" onClick=${async () => { await act('library.link_files', { task_id: file.id, answer_id: f.id, kind }, { toast: 'Verknüpft' }); onClose(); }}>
        <div style="min-width:0"><div class="file-name">${f.name}</div><div class="tiny faint">${fileSub(f, kinds)}</div></div></div>`)}
    </div>
  <//>`;
}

function UploadModal({ course, onClose }) {
  const { courses, kinds } = useApp();
  const [files, setFiles] = useState([]);
  const [cid, setCid] = useState(course || courses[0]?.id);
  const [kind, setKind] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    if (window.COCKPIT_DEMO) { window.__toast?.('In der Demo können keine Dateien hochgeladen werden.', null, true); setBusy(false); return; }
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file); fd.append('course_id', cid || ''); fd.append('kind', kind);
        const r = await fetch('/api/files/upload', { method: 'POST', body: fd });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
      }
      bump(); window.__toast?.(`${files.length} Datei(en) hinzugefügt`); onClose();
    } catch (e) { window.__toast?.(e.message, null, true); } finally { setBusy(false); }
  };
  return html`<${Modal} title="Datei hinzufügen" onClose=${onClose} actions=${html`
    <button class="btn" onClick=${onClose}>Abbrechen</button>
    <button class="btn primary" disabled=${!files.length || busy} onClick=${send}>${busy ? 'Lädt …' : 'Hinzufügen'}</button>`}>
    <p class="small faint" style="margin-top:-8px">Die Datei kommt in den eigenen Bereich des Cockpits, nicht in deinen Materialordner.</p>
    <div class="form-grid">
      <label class="field full">Datei(en)<input class="input" type="file" multiple onChange=${(e) => setFiles([...e.target.files])} /></label>
      <label class="field">Fach<select class="input" value=${cid} onChange=${(e) => setCid(e.target.value)}>
        ${courses.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      <label class="field">Art<select class="input" value=${kind} onChange=${(e) => setKind(e.target.value)}>
        <option value="">automatisch</option>${Object.entries(kinds).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select></label>
    </div>
  <//>`;
}

// ---------------- viewer ----------------
function Pane({ file, title, covered, onReveal, dark, zoom, extra }) {
  return html`<div class="pane">
    <div class="pane-head">${title}<span class="spacer"></span>${extra}</div>
    <div class="pdf ${covered ? 'locked' : ''}">
      ${covered && html`<div class="cover"><div>
        <${Icon} name="eyeoff" size="30" />
        <p>Lösung ist verdeckt. Erst selbst probieren.</p>
        <button class="btn primary" onClick=${onReveal}><${Icon} name="eye" /> Lösung zeigen</button>
      </div></div>`}
      ${file ? html`<${FileView} file=${file} dark=${dark} zoom=${zoom} key=${file.id} />` : html`<div class="empty"><b>Keine Datei</b></div>`}
    </div>
  </div>`;
}

function Viewer({ id }) {
  const { courses, kinds } = useApp();
  const { data: f, error } = useOp('library.get_file', { id });
  const [split, setSplit] = useState(true);
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('darkpages') === '1'; } catch { return false; } });
  const [zoom, setZoom] = useState(1);
  const [answerId, setAnswerId] = useState(null);
  const [revealed, setRevealed] = useState({});
  const [dialog, setDialog] = useState(null);
  useEffect(() => { setAnswerId(null); setRevealed({}); }, [id]);
  useEffect(() => { try { localStorage.setItem('darkpages', dark ? '1' : '0'); } catch { /* storage unavailable */ } }, [dark]);
  if (error) return html`<div class="card viewer"><div class="empty"><b>Datei nicht gefunden</b>${error}</div></div>`;
  if (!f) return html`<div class="card viewer"></div>`;

  const c = courseOf(courses, f.course_id);
  // When an answer file is opened, show its task on the left and the answer (uncovered) on the right.
  const isAnswer = ANSWER.has(f.kind) && f.answers_to.length > 0;
  const left = isAnswer ? f.answers_to[0] : f;
  const rank = { solution: 0, own_solution: 1, feedback: 2, related: 3 };
  const answers = isAnswer ? [f] : [...f.answers].sort((a, b) => (rank[a.link_kind] ?? 9) - (rank[b.link_kind] ?? 9));
  const ans = answers.find((a) => a.id === answerId) || answers[0];
  const covered = ans && !isAnswer && ['solution', 'exam_solution', 'feedback'].includes(ans.kind) && !revealed[ans.id];
  const showSplit = split && answers.length > 0;
  const linkLabel = { solution: 'Musterlösung', own_solution: 'Eigene Lösung', feedback: 'Feedback', related: 'Verwandt' };

  return html`<div class="card viewer">
    <div class="viewer-head">
      <button class="btn sm icon ghost lib-back" aria-label="Zurück zur Liste" onClick=${() => navigate('/bibliothek' + (f.course_id ? '?course=' + f.course_id : ''))}><${Icon} name="left" /></button>
      <div style="min-width:0;flex:1">
        <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${f.title || f.name}</div>
        <div class="row wrap" style="gap:6px;margin-top:4px">
          <span class="tag c" style="--c:${c.color}">${c.short}</span>
          <span class="tag">${kinds[f.kind]}</span>
          ${f.week != null && html`<span class="tag">Woche ${f.week}</span>`}
          ${f.sheet != null && html`<span class="tag">Blatt ${f.sheet}</span>`}
          ${(f.semester || f.year) && html`<span class="tag">${f.semester || ''} ${f.year || ''}</span>`}
          ${f.tags.map((t) => html`<span class="tag">#${t}</span>`)}
          ${f.hidden ? html`<span class="tag">ausgeblendet</span>` : null}
        </div>
      </div>
      <div class="row" style="gap:4px">
        <button class="btn sm icon ghost" aria-label="Verkleinern" onClick=${() => setZoom(Math.max(0.5, zoom - 0.15))}><${Icon} name="zoomout" /></button>
        <button class="btn sm icon ghost" aria-label="Vergrößern" onClick=${() => setZoom(Math.min(2.5, zoom + 0.15))}><${Icon} name="zoomin" /></button>
        <button class="btn sm icon ghost ${dark ? 'on' : ''}" aria-label="Dunkle Seiten" aria-pressed=${dark} title="Dunkle Seiten" onClick=${() => setDark(!dark)}><${Icon} name=${dark ? 'moon' : 'sun'} /></button>
        ${answers.length > 0 && html`<button class="btn sm icon ghost" aria-label="Geteilte Ansicht" aria-pressed=${split} title="Aufgabe | Lösung" onClick=${() => setSplit(!split)}><${Icon} name="split" /></button>`}
        <button class="btn sm icon ghost" aria-label="Lösung verknüpfen" title="Lösung verknüpfen" onClick=${() => setDialog('link')}><${Icon} name="link" /></button>
        <button class="btn sm icon ghost" aria-label="Metadaten bearbeiten" title="Metadaten" onClick=${() => setDialog('meta')}><${Icon} name="edit" /></button>
        <a class="btn sm icon ghost" aria-label="In neuem Tab öffnen" title="In neuem Tab öffnen" href=${fileURL(f.id)} target="_blank" rel="noopener"><${Icon} name="open" /></a>
      </div>
    </div>
    <div class="split ${showSplit ? '' : 'single'}">
      <${Pane} file=${left} dark=${dark} zoom=${zoom} title=${html`<span class="small muted">${isAnswer ? 'Aufgabe' : kinds[left.kind]}</span>`} />
      ${showSplit && html`<${Pane} file=${ans} dark=${dark} zoom=${zoom} covered=${covered}
        onReveal=${() => setRevealed({ ...revealed, [ans.id]: true })}
        title=${answers.length > 1
          ? html`<div class="seg">${answers.map((a) => html`<button class=${a.id === ans.id ? 'on' : ''} onClick=${() => setAnswerId(a.id)}
              title=${a.name}>${linkLabel[a.link_kind] || kinds[a.kind]}</button>`)}</div>`
          : html`<span class="small muted">${linkLabel[ans.link_kind] || kinds[ans.kind]}</span>`}
        extra=${!covered && ans && !isAnswer && html`<button class="btn sm ghost" onClick=${() => setRevealed({ ...revealed, [ans.id]: false })}><${Icon} name="eyeoff" /> Verdecken</button>`} />`}
    </div>
    ${dialog === 'meta' && html`<${MetaModal} file=${f} onClose=${() => setDialog(null)} />`}
    ${dialog === 'link' && html`<${LinkModal} file=${left} onClose=${() => setDialog(null)} />`}
  </div>`;
}

// ---------------- list ----------------
function FileList({ course, kind, query, selectedId }) {
  const { courses, kinds } = useApp();
  const list = useOp('library.list_files', { course_id: course, kind });
  const search = useOp('library.search', { query: query || '', course_id: course, kind }, []);
  const open = (id) => navigate(`/bibliothek/${id}?${new URLSearchParams({ ...(course ? { course } : {}), ...(query ? { q: query } : {}) })}`);

  if (query) {
    const rows = search.data || [];
    return html`<div>
      ${rows.length === 0 && !search.loading && html`<div class="empty"><b>Keine Treffer</b>Gesucht wird im Text aller indexierten PDFs.</div>`}
      ${rows.map((r) => {
        const c = courseOf(courses, r.course_id);
        return html`<div class="file-row ${r.file_id === selectedId ? 'sel' : ''}" style="--c:${c.color};align-items:flex-start" onClick=${() => open(r.file_id)} key=${r.file_id + '-' + r.page}>
          <div class="file-ico">${badge({ kind: r.kind, ext: '' })}</div>
          <div style="min-width:0;flex:1"><div class="file-name">${r.name}</div>
            <div class="tiny faint">${c.short} · ${r.kind_label} · Seite ${r.page}</div><${Snippet} text=${r.snippet} /></div>
        </div>`;
      })}
    </div>`;
  }
  const files = list.data || [];
  const groups = {};
  for (const f of files) (groups[f.kind] ||= []).push(f);
  const order = KIND_ORDER.filter((k) => groups[k]);
  return html`<div>
    ${files.length === 0 && !list.loading && html`<div class="empty"><b>Noch keine Dateien</b>Prüfe in den Einstellungen den Materialordner und starte die Indexierung.</div>`}
    ${order.map((k) => html`<div key=${k}>
      <div class="group-title">${kinds[k]} <span style="font-weight:500">· ${groups[k].length}</span></div>
      ${groups[k].map((f) => {
        const c = courseOf(courses, f.course_id);
        return html`<div class="file-row ${f.id === selectedId ? 'sel' : ''}" style="--c:${c.color}" key=${f.id} onClick=${() => open(f.id)}>
          <div class="file-ico">${badge(f)}</div>
          <div style="min-width:0;flex:1"><div class="file-name">${f.title || f.name}</div>
            <div class="tiny faint">${course ? '' : c.short + ' · '}${fileSub(f, kinds)}${f.answer_count ? ' · ' + f.answer_count + ' Lösung' + (f.answer_count > 1 ? 'en' : '') : ''}</div></div>
          ${f.cloud_only ? html`<span class="tag">iCloud</span>` : null}
        </div>`;
      })}
    </div>`)}
  </div>`;
}

export function Library({ path, params }) {
  const { courses, kinds } = useApp();
  const id = Number(path.split('/')[2]) || null;
  const course = params.get('course') || null;
  const [kind, setKind] = useState('');
  const [q, setQ] = useState(params.get('q') || '');
  const [debounced, setDebounced] = useState(q);
  const [upload, setUpload] = useState(false);
  const status = useOp('library.status');
  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const setCourse = (cid) => navigate('/bibliothek' + (id ? '/' + id : '') + (cid ? '?course=' + cid : ''));
  const st = status.data?.status;
  useEffect(() => { // keep polling while the indexer runs
    if (!st?.running) return;
    const t = setTimeout(() => { status.reload(); bump(); }, 1500);
    return () => clearTimeout(t);
  }, [st]);

  return html`<div class="page wide fade-in" style="padding-bottom:20px">
    <div class="page-head" style="margin-bottom:18px">
      <div><div class="eyebrow">${st?.running ? `Indexiere … ${st.done}/${st.total}` : 'Alle Materialien, durchsuchbar'}</div><h1>Bibliothek</h1></div>
      <div class="row">
        <button class="btn sm" onClick=${() => act('library.reindex', {}, { toast: 'Indexierung gestartet', undo: false }).then(() => status.reload())}>
          <${Icon} name="refresh" /> Neu einlesen</button>
        <button class="btn sm primary" onClick=${() => setUpload(true)}><${Icon} name="upload" /> Hinzufügen</button>
      </div>
    </div>
    <div class="lib ${id ? 'has-sel' : ''}">
      <div class="card lib-list">
        <div class="row" style="position:relative;margin-bottom:12px">
          <span style="position:absolute;left:11px;top:9px;color:var(--t3)"><${Icon} name="search" size="18" /></span>
          <input class="input" type="search" style="padding-left:36px" placeholder="Im Text aller PDFs suchen" value=${q}
            onInput=${(e) => setQ(e.target.value)} aria-label="Volltextsuche" />
        </div>
        <div class="row wrap" style="gap:6px;margin-bottom:10px">
          <button class="chip ${!course ? 'on' : ''}" style="--c:#fff" onClick=${() => setCourse(null)}>Alle</button>
          ${courses.map((c) => html`<button class="chip ${course === c.id ? 'on' : ''}" style="--c:${c.color}" onClick=${() => setCourse(c.id)}>
            <span class="dot"></span>${c.short}</button>`)}
        </div>
        <select class="input" value=${kind} onChange=${(e) => setKind(e.target.value)} aria-label="Dateiart">
          <option value="">Alle Arten</option>${Object.entries(kinds).map(([k, v]) => html`<option value=${k}>${v}</option>`)}
        </select>
        <${FileList} course=${course} kind=${kind || null} query=${debounced} selectedId=${id} />
      </div>
      ${id ? html`<${Viewer} id=${id} key=${id} />`
        : html`<div class="card lib-empty" style="display:grid;place-items:center"><div class="empty">
            <${Icon} name="split" size="34" /><b style="margin-top:10px">Datei wählen</b>Aufgabe links, Lösung rechts – die Lösung bleibt verdeckt, bis du sie aufdeckst.
          </div></div>`}
    </div>
    ${upload && html`<${UploadModal} course=${course} onClose=${() => setUpload(false)} />`}
  </div>`;
}

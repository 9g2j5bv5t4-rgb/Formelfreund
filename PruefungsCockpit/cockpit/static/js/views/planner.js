// Planner: calendar, day timeline, backlog with drag & drop, rescheduling, week statistics.
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  html, Icon, Check, Bar, Seg, Tex, Modal, fmtLong, fmtShort, fmtMonth, parseISO, iso, addDays, todayISO,
  toMin, toHHMM, hours,
} from '../ui.js';
import { useOp, act, api } from '../api.js';
import { useApp, courseOf, navigate } from '../store.js';

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const PX = 1.05; // pixels per minute in the day timeline

// ---------------- calendar ----------------
function MonthGrid({ year, month, days, courses, selected, onSelect, onDropTodo, today }) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const n = new Date(year, month + 1, 0).getDate();
  const all = [...Array(offset).fill(null), ...Array.from({ length: n }, (_, i) => iso(new Date(year, month, i + 1)))];
  // drop whole weeks that contain no planned day (e.g. early December)
  const cells = [];
  for (let i = 0; i < all.length; i += 7) {
    const wk = all.slice(i, i + 7);
    if (wk.some((d) => d && days[d])) cells.push(...wk);
  }
  const examOf = Object.fromEntries(courses.map((c) => [c.exam_date, c]));
  const [over, setOver] = useState(null);
  return html`<div class="month">
    <div class="month-title">${fmtMonth(first)}</div>
    <div class="cal">
      ${WD.map((w) => html`<div class="wd">${w}</div>`)}
      ${cells.map((d, i) => {
        const day = d && days[d];
        if (!day) return html`<div class="cell out" key=${'o' + i}></div>`;
        const exam = examOf[d];
        const per = Object.entries(day.courses || {}).filter(([, v]) => v.planned > 0);
        const cls = ['cell', day.kind, d === selected ? 'sel' : '', d === today ? 'today' : '', d < today ? 'past' : '',
          over === d ? 'drop' : ''].join(' ');
        return html`<div class=${cls} key=${d} style=${exam ? `--c:${exam.color}` : ''} role="button" tabindex="0"
          aria-label=${fmtLong(d)} aria-pressed=${d === selected}
          onClick=${() => onSelect(d)} onKeyDown=${(e) => e.key === 'Enter' && onSelect(d)}
          onDragOver=${(e) => { e.preventDefault(); setOver(d); }} onDragLeave=${() => setOver(null)}
          onDrop=${(e) => { e.preventDefault(); setOver(null); onDropTodo(e, d); }}>
          <span class="d">${parseISO(d).getDate()}</span>
          ${exam ? html`<span class="lbl">${exam.short}</span>`
            : day.kind === 'free' ? html`<span class="lbl" style="color:var(--t3)">frei</span>`
            : html`<div class="mini">${per.map(([cid, v]) => html`<i style="--w:${v.planned};--c:${courseOf(courses, cid === '_' ? null : cid).color};opacity:${v.done >= v.planned ? 1 : 0.55}"></i>`)}</div>`}
        </div>`;
      })}
    </div>
  </div>`;
}

// ---------------- block editor ----------------
function BlockModal({ block, date, onClose }) {
  const { courses, meta } = useApp();
  const [f, setF] = useState(block ? { ...block } : {
    date, start: '09:00', end: '10:30', course_id: courses[0]?.id || '', activity: 'review', title: '', note: '', ref: '',
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    const args = { date: f.date, start: f.start, end: f.end, course_id: f.course_id || null, activity: f.activity,
      title: f.title, note: f.note, ref: f.ref };
    if (block) await act('planner.update_block', { id: block.id, ...args }, { toast: 'Block gespeichert' });
    else await act('planner.add_block', args, { toast: 'Block angelegt' });
    onClose();
  };
  const del = async () => { await act('planner.delete_block', { id: block.id }, { toast: 'Block gelöscht' }); onClose(); };
  return html`<${Modal} title=${block ? 'Block bearbeiten' : 'Neuer Block'} onClose=${onClose} actions=${html`
    ${block && html`<button class="btn danger" onClick=${del}><${Icon} name="trash" /> Löschen</button>`}
    <span class="spacer"></span>
    <button class="btn" onClick=${onClose}>Abbrechen</button>
    <button class="btn primary" onClick=${save}>${block ? 'Speichern' : 'Anlegen'}</button>`}>
    <div class="form-grid">
      <label class="field full">Titel<input class="input" value=${f.title} onInput=${set('title')} placeholder="z. B. AVL-Bäume, Rotationen" autofocus /></label>
      <label class="field">Fach<select class="input" value=${f.course_id || ''} onChange=${set('course_id')}>
        <option value="">Allgemein</option>
        ${courses.map((c) => html`<option value=${c.id}>${c.name}</option>`)}
      </select></label>
      <label class="field">Aktivität<select class="input" value=${f.activity} onChange=${set('activity')}>
        ${Object.entries(meta.activities).map(([k, v]) => html`<option value=${k}>${v}</option>`)}
      </select></label>
      <label class="field">Datum<input class="input" type="date" value=${f.date} onInput=${set('date')} /></label>
      <div class="row" style="gap:10px">
        <label class="field" style="flex:1">Start<input class="input" type="time" step="300" value=${f.start} onInput=${set('start')} /></label>
        <label class="field" style="flex:1">Ende<input class="input" type="time" step="300" value=${f.end} onInput=${set('end')} /></label>
      </div>
      <label class="field full">Verknüpfung<input class="input" value=${f.ref} onInput=${set('ref')} placeholder="z. B. Altklausur FS24, Aufgabe 3" /></label>
      <label class="field full">Notiz<textarea class="input" value=${f.note} onInput=${set('note')} placeholder="Formeln mit $…$, z. B. $\\det(A)\\neq 0$"></textarea></label>
    </div>
  <//>`;
}

// ---------------- free day ----------------
function FreeDayModal({ date, onClose }) {
  const { courses } = useApp();
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => { api('planner.free_day', { date }).then(setPreview).catch((e) => setErr(e.message)); }, [date]);
  const apply = async () => {
    await act('planner.free_day', { date, apply: true }, { toast: `${fmtShort(date)} ist jetzt frei` });
    onClose();
  };
  const label = { move: 'verschoben', backlog: 'zurück in den Backlog', drop: 'entfällt' };
  return html`<${Modal} title=${'Tag freigeben: ' + fmtLong(date)} onClose=${onClose} wide actions=${html`
    <button class="btn" onClick=${onClose}>Abbrechen</button>
    <button class="btn primary" disabled=${!preview} onClick=${apply}>Freigeben und verschieben</button>`}>
    ${err && html`<p class="muted">${err}</p>`}
    ${preview && (preview.moves.length === 0
      ? html`<p class="muted">An diesem Tag sind keine offenen Blöcke. Er wird einfach als frei markiert.</p>`
      : html`<p class="muted small" style="margin-top:-6px">Offene Blöcke wandern zuerst in Puffer, dann in freie Lücken – immer vor der jeweiligen Prüfung.</p>
        <div class="move-list">${preview.moves.map((m) => {
          const c = courseOf(courses, m.course_id);
          return html`<div class="move" style="--c:${c.color}"><span class="vbar"></span><div>
            <div style="font-weight:600"><${Tex} text=${m.title || '—'} /> <span class="faint small">· ${c.short}</span></div>
            <div class="small muted tnum">${m.from.slice(11)}<span class="arrow">→</span>${m.action === 'move'
              ? html`<b style="color:var(--t1)">${fmtShort(m.to.slice(0, 10))}, ${m.to.slice(11)}</b> ${m.via === 'buffer' ? '(Puffer)' : ''}`
              : label[m.action]}</div>
          </div></div>`;
        })}</div>`)}
  <//>`;
}

// ---------------- day panel ----------------
function DayPanel({ date, onDropTodo }) {
  const { courses, meta } = useApp();
  const { data: day } = useOp('planner.day', { date });
  const [edit, setEdit] = useState(null);
  const [freeing, setFreeing] = useState(false);
  const [over, setOver] = useState(false);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  if (!day) return html`<div class="card" style="min-height:400px"></div>`;

  const ws = toMin(day.start), we = toMin(day.end);
  const from = Math.min(7 * 60, Math.floor(ws / 60) * 60, ...day.blocks.map((b) => Math.floor(toMin(b.start) / 60) * 60));
  const to = Math.max(21 * 60, Math.ceil(we / 60) * 60, ...day.blocks.map((b) => Math.ceil(toMin(b.end) / 60) * 60));
  const y = (m) => (m - from) * PX;
  const planned = day.blocks.filter((b) => b.activity !== 'buffer');
  const pMin = planned.reduce((s, b) => s + toMin(b.end) - toMin(b.start), 0);
  const dMin = planned.filter((b) => b.done).reduce((s, b) => s + toMin(b.end) - toMin(b.start), 0);
  const isToday = date === todayISO();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const saveField = (k) => (e) => e.target.value !== (day[k] || '') && act('planner.set_day', { date, [k]: e.target.value });

  const dropAt = (e) => {
    e.preventDefault(); setOver(false);
    const rect = e.currentTarget.getBoundingClientRect();
    const m = Math.round((from + (e.clientY - rect.top) / PX) / 15) * 15;
    onDropTodo(e, date, toHHMM(Math.max(0, Math.min(m, 23 * 60))));
  };

  return html`<div class="card">
    <div class="card-head" style="align-items:flex-start">
      <div>
        <div class="eyebrow">${isToday ? 'Heute' : fmtShort(date).split(',')[0]}</div>
        <h2 style="font-size:21px">${fmtLong(date).replace(/^\w+, /, '')}</h2>
      </div>
      <div class="row">
        <button class="btn sm icon ghost" aria-label="Vorheriger Tag" onClick=${() => navigate('/planer?d=' + addDays(date, -1))}><${Icon} name="left" /></button>
        <button class="btn sm icon ghost" aria-label="Nächster Tag" onClick=${() => navigate('/planer?d=' + addDays(date, 1))}><${Icon} name="right" /></button>
      </div>
    </div>
    <div class="row wrap" style="margin-bottom:14px">
      <${Seg} value=${day.kind} onChange=${(k) => act('planner.set_day', { date, kind: k }, { toast: 'Tagesart geändert' })}
        options=${Object.entries(meta.day_kinds)} />
      <span class="spacer"></span>
      <input class="input" type="time" style="width:auto;min-height:32px;padding:4px 8px" value=${day.start} aria-label="Tagesbeginn"
        onChange=${(e) => act('planner.set_day', { date, start: e.target.value })} />
      <span class="faint">–</span>
      <input class="input" type="time" style="width:auto;min-height:32px;padding:4px 8px" value=${day.end} aria-label="Tagesende"
        onChange=${(e) => act('planner.set_day', { date, end: e.target.value })} />
    </div>
    <div class="row wrap" style="margin-bottom:16px">
      <button class="btn primary sm" onClick=${() => setEdit('new')}><${Icon} name="plus" /> Block</button>
      <button class="btn sm" onClick=${() => setFreeing(true)}><${Icon} name="sun" /> Tag freigeben</button>
      <span class="spacer"></span>
      ${pMin > 0 && html`<span class="small muted tnum">${hours(dMin)} / ${hours(pMin)}</span>`}
    </div>
    ${pMin > 0 && html`<div style="margin:-6px 0 16px"><${Bar} value=${dMin} max=${pMin} color="#f5f5f7" label="Fortschritt" /></div>`}

    <div class="timeline drop-zone ${over ? 'over' : ''}" style="height:${(to - from) * PX}px"
      onDragOver=${(e) => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${dropAt}>
      <div class="window" style="top:${y(ws)}px;height:${(we - ws) * PX}px"></div>
      ${Array.from({ length: (to - from) / 60 + 1 }, (_, i) => from + i * 60).map((m) => html`
        <div class="hline" style="top:${y(m)}px"></div><span class="hour" style="top:${y(m)}px">${toHHMM(m)}</span>`)}
      ${isToday && nowMin > from && nowMin < to && html`<div class="now-line" style="top:${y(nowMin)}px"></div>`}
      ${day.blocks.map((b) => {
        const c = courseOf(courses, b.course_id);
        const hgt = Math.max(24, (toMin(b.end) - toMin(b.start)) * PX - 3);
        return html`<div key=${b.id} class="tblock ${b.done ? 'done' : ''} ${b.activity === 'buffer' ? 'buffer' : ''}"
          style="--c:${c.color};top:${y(toMin(b.start)) + 1}px;height:${hgt}px" onClick=${() => setEdit(b)}
          role="button" tabindex="0" onKeyDown=${(e) => e.key === 'Enter' && setEdit(b)}>
          ${b.activity !== 'buffer' && html`<${Check} on=${b.done} onClick=${() => act('planner.toggle_block', { id: b.id })} />`}
          <div style="min-width:0">
            <div class="t"><${Tex} text=${b.title || meta.activities[b.activity]} /></div>
            ${hgt > 38 && html`<div class="s">${b.start}–${b.end} · ${b.activity === 'buffer' ? 'Puffer' : c.short + ' · ' + meta.activities[b.activity]}</div>`}
            ${hgt > 60 && b.note && html`<div class="s" style="margin-top:3px"><${Tex} text=${b.note} /></div>`}
          </div>
        </div>`;
      })}
    </div>

    <div class="sep"></div>
    <div class="form-grid">
      <label class="field full">Notiz zum Tag<textarea class="input" key=${date + 'n'} defaultValue=${day.note} onBlur=${saveField('note')} placeholder="Was ist heute wichtig?"></textarea></label>
      <label class="field full">Tagesrückblick<textarea class="input" key=${date + 'r'} defaultValue=${day.review} onBlur=${saveField('review')} placeholder="Was lief gut, was nicht? Was nehme ich mit?"></textarea></label>
    </div>
    ${edit && html`<${BlockModal} block=${edit === 'new' ? null : edit} date=${date} onClose=${() => setEdit(null)} />`}
    ${freeing && html`<${FreeDayModal} date=${date} onClose=${() => setFreeing(false)} />`}
  </div>`;
}

// ---------------- backlog ----------------
function TodoModal({ todo, onClose }) {
  const { courses, meta } = useApp();
  const [f, setF] = useState(todo ? { ...todo } : { title: '', course_id: courses[0]?.id, activity: 'review', est_min: 90, note: '', priority: 2 });
  const set = (k, num) => (e) => setF({ ...f, [k]: num ? Number(e.target.value) : e.target.value });
  const save = async () => {
    const args = { title: f.title, course_id: f.course_id || null, activity: f.activity, est_min: f.est_min, note: f.note, priority: f.priority };
    if (!args.title.trim()) return;
    if (todo) await act('planner.update_todo', { id: todo.id, ...args }, { toast: 'To-do gespeichert' });
    else await act('planner.add_todo', args, { toast: 'To-do angelegt' });
    onClose();
  };
  const del = async () => { await act('planner.delete_todo', { id: todo.id }, { toast: 'To-do gelöscht' }); onClose(); };
  return html`<${Modal} title=${todo ? 'To-do bearbeiten' : 'Neues To-do'} onClose=${onClose} actions=${html`
    ${todo && html`<button class="btn danger" onClick=${del}><${Icon} name="trash" /> Löschen</button>`}
    <span class="spacer"></span>
    <button class="btn" onClick=${onClose}>Abbrechen</button>
    <button class="btn primary" onClick=${save}>${todo ? 'Speichern' : 'Anlegen'}</button>`}>
    <div class="form-grid">
      <label class="field full">Was ist zu tun?<input class="input" value=${f.title} onInput=${set('title')} autofocus
        placeholder="z. B. Altklausuren: alle DP-Aufgaben" onKeyDown=${(e) => e.key === 'Enter' && save()} /></label>
      <label class="field">Fach<select class="input" value=${f.course_id || ''} onChange=${set('course_id')}>
        <option value="">Allgemein</option>${courses.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select></label>
      <label class="field">Aktivität<select class="input" value=${f.activity} onChange=${set('activity')}>
        ${Object.entries(meta.activities).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select></label>
      <label class="field">Dauer (Minuten)<input class="input" type="number" min="15" step="15" value=${f.est_min} onInput=${set('est_min', true)} /></label>
      <label class="field">Priorität<select class="input" value=${f.priority} onChange=${set('priority', true)}>
        <option value="1">Hoch</option><option value="2">Normal</option><option value="3">Niedrig</option></select></label>
      <label class="field full">Notiz<textarea class="input" value=${f.note} onInput=${set('note')}></textarea></label>
    </div>
  <//>`;
}

function Backlog({ selected }) {
  const { courses, meta } = useApp();
  const [filter, setFilter] = useState(null);
  const [edit, setEdit] = useState(null);
  const { data: todos } = useOp('planner.list_todos', { course_id: filter });
  const open = (todos || []).filter((t) => !t.scheduled.length);
  const planned = (todos || []).filter((t) => t.scheduled.length);
  const item = (t) => {
    const c = courseOf(courses, t.course_id);
    return html`<div class="todo ${t.priority === 1 ? 'prio' : ''}" key=${t.id} style="--c:${c.color}" draggable="true"
      onDragStart=${(e) => { e.dataTransfer.setData('text/plain', 'todo:' + t.id); e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('dragging'); }}
      onDragEnd=${(e) => e.currentTarget.classList.remove('dragging')}>
      <span class="vbar"></span>
      <div style="flex:1;min-width:0" onClick=${() => setEdit(t)} role="button" tabindex="0">
        <div style="font-weight:550;font-size:14px"><${Tex} text=${t.title} /></div>
        <div class="meta">${c.short} · ${meta.activities[t.activity]} · ${t.est_min} min${t.priority === 1 ? ' · hoch' : ''}
          ${t.scheduled.length ? ' · ' + t.scheduled.map(fmtShort).join(', ') : ''}</div>
      </div>
      ${!t.scheduled.length && html`<button class="btn sm icon ghost" title="Am gewählten Tag einplanen" aria-label="Am gewählten Tag einplanen"
        onClick=${() => act('planner.schedule_todo', { todo_id: t.id, date: selected }, { toast: `Eingeplant: ${fmtShort(selected)}` })}><${Icon} name="right" /></button>`}
    </div>`;
  };
  return html`<div class="card backlog">
    <div class="card-head"><h2>Backlog</h2>
      <button class="btn sm primary" onClick=${() => setEdit('new')}><${Icon} name="plus" /> To-do</button></div>
    <div class="row wrap" style="gap:6px;margin-bottom:14px">
      <button class="chip ${!filter ? 'on' : ''}" style="--c:#fff" onClick=${() => setFilter(null)}>Alle</button>
      ${courses.map((c) => html`<button class="chip ${filter === c.id ? 'on' : ''}" style="--c:${c.color}" onClick=${() => setFilter(c.id)}>
        <span class="dot"></span>${c.short}</button>`)}
    </div>
    <p class="tiny faint" style="margin:-4px 0 12px">Auf einen Tag im Kalender oder an eine Uhrzeit ziehen, oder mit → am gewählten Tag einplanen.</p>
    <div class="stack" style="gap:8px">
      ${open.length === 0 && html`<div class="empty"><b>Backlog ist leer</b>Alles, was noch zu tun ist, kommt hierhin.</div>`}
      ${open.map(item)}
    </div>
    ${planned.length > 0 && html`<div class="group-title" style="margin-left:2px">Eingeplant</div><div class="stack" style="gap:8px">${planned.map(item)}</div>`}
    ${edit && html`<${TodoModal} todo=${edit === 'new' ? null : edit} onClose=${() => setEdit(null)} />`}
  </div>`;
}

// ---------------- week stats ----------------
function WeekStats({ date }) {
  const { courses, meta } = useApp();
  const { data } = useOp('planner.week', { date });
  if (!data) return null;
  const maxC = Math.max(1, ...Object.values(data.courses).map((v) => v.planned));
  const acts = Object.entries(data.activities).sort((a, b) => b[1].planned - a[1].planned);
  return html`<div class="card" style="margin-top:16px">
    <div class="card-head"><h2>Woche</h2><span class="small muted">${fmtShort(data.start)} – ${fmtShort(data.end)}</span></div>
    <div class="kv" style="margin-bottom:8px"><span>Erledigt</span><span class="tnum">${hours(data.total.done)} / ${hours(data.total.planned)}</span></div>
    <${Bar} value=${data.total.done} max=${data.total.planned} color="#f5f5f7" thick label="Woche gesamt" />
    <div class="stack" style="margin-top:16px;gap:12px">
      ${courses.map((c) => {
        const v = data.courses[c.id] || { planned: 0, done: 0 };
        return html`<div style="--c:${c.color}">
          <div class="kv"><span class="row" style="gap:7px"><span class="dot"></span>${c.short}</span><span class="tnum">${hours(v.done)} / ${hours(v.planned)}</span></div>
          <div style="width:${(v.planned / maxC) * 100}%;min-width:6px;margin-top:6px"><${Bar} value=${v.done} max=${v.planned} label=${c.short} /></div>
        </div>`;
      })}
    </div>
    ${acts.length > 0 && html`<div class="sep"></div><div class="stack" style="gap:6px">
      ${acts.map(([k, v]) => html`<div class="kv"><span>${meta.activities[k] || k}</span><span class="tnum">${hours(v.planned)}</span></div>`)}
    </div>`}
  </div>`;
}

// ---------------- page ----------------
export function Planner({ params }) {
  const { courses } = useApp();
  const { data: cal } = useOp('planner.calendar');
  const today = todayISO();
  const days = useMemo(() => Object.fromEntries((cal || []).map((d) => [d.date, d])), [cal]);
  const range = cal && cal.length ? [cal[0].date, cal[cal.length - 1].date] : null;
  let selected = params.get('d');
  if (!selected && range) selected = today < range[0] ? range[0] : today > range[1] ? range[1] : today;
  selected = selected || today;
  const select = (d) => navigate('/planer?d=' + d);

  const onDropTodo = async (e, date, start) => {
    const raw = e.dataTransfer.getData('text/plain') || '';
    if (!raw.startsWith('todo:')) return;
    await act('planner.schedule_todo', { todo_id: Number(raw.slice(5)), date, ...(start ? { start } : {}) },
      { toast: `Eingeplant: ${fmtShort(date)}${start ? ', ' + start : ''}` });
  };

  const months = useMemo(() => {
    if (!range) return [];
    const out = []; const a = parseISO(range[0]), b = parseISO(range[1]);
    for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d <= b; d.setMonth(d.getMonth() + 1)) out.push([d.getFullYear(), d.getMonth()]);
    return out;
  }, [range && range[0], range && range[1]]);

  return html`<div class="page wide fade-in">
    <div class="page-head">
      <div><div class="eyebrow">19. Dezember – 13. Februar</div><h1>Planer</h1></div>
      <div class="row">
        <button class="btn sm" onClick=${() => select(today)}>Heute</button>
      </div>
    </div>
    <div class="planner">
      <div>
        <div class="card">
          ${months.map(([y, m]) => html`<${MonthGrid} key=${y + '-' + m} year=${y} month=${m} days=${days} courses=${courses}
            selected=${selected} onSelect=${select} onDropTodo=${onDropTodo} today=${today} />`)}
        </div>
        <${WeekStats} date=${selected} />
      </div>
      <${DayPanel} date=${selected} onDropTodo=${onDropTodo} />
      <${Backlog} selected=${selected} />
    </div>
  </div>`;
}


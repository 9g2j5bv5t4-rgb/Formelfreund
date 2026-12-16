// Static demo: answers /api/ops/* in the browser from a bundled data snapshot.
// Mirrors the Python services closely enough to click through the whole UI. Nothing is saved.
(() => {
  window.COCKPIT_DEMO = true;
  const base = new URL('.', document.baseURI);
  let S = null; // state
  const ready = fetch(new URL('demo-data.json', base)).then((r) => r.json()).then((d) => { S = d; S.version = 1; S.undo = []; S.history = []; });
  window.COCKPIT_FILE_URL = (id) => {
    const f = S && S.files.find((x) => x.id === id);
    return new URL(`files/${id}.${f ? f.ext : 'pdf'}`, base).href;
  };

  class OpError extends Error {}
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => isoOf(new Date());
  const toMin = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim()); if (!m) throw new OpError(`Ungültige Uhrzeit: ${t}`); return +m[1] * 60 + +m[2]; };
  const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const dur = (b) => toMin(b.end) - toMin(b.start);
  const checkDate = (d) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || isNaN(parse(d))) throw new OpError(`Ungültiges Datum: ${d}`); return d; };
  const ACT = { review: 'Wiederholung', cheatsheet: 'Spickzettel', past_exam: 'Altklausur nach Thema', drill: 'Drill', mock: 'Mock',
    mistakes: 'Fehlerbuch-Wiederholung', buffer: 'Puffer', other: 'Sonstiges' };
  const KINDS_DAY = { study: 'Lerntag', half: 'Halber Tag', free: 'Frei', exam: 'Prüfung' };
  const nextId = (arr) => Math.max(0, ...arr.map((x) => x.id)) + 1;

  function write(summary, fn) {
    const before = clone({ courses: S.courses, days: S.days, blocks: S.blocks, todos: S.todos, files: S.files, links: S.links, settings: S.settings });
    const res = fn();
    S.undo.push({ summary, before });
    S.history.unshift({ batch: String(S.undo.length), ts: new Date().toISOString().replace('T', ' ').slice(0, 19), actor: 'app', summary, changes: 1, undone: false });
    S.version++;
    return res;
  }
  function ensureDay(d) {
    let day = S.days.find((x) => x.date === d);
    if (!day) { day = { date: d, kind: 'study', start: '08:30', end: '18:30', note: '', review: '' }; S.days.push(day); S.days.sort((a, b) => a.date.localeCompare(b.date)); }
    return day;
  }
  function findGap(day, blocks, need) {
    const lo = toMin(day.start), hi = toMin(day.end);
    let cur = lo;
    for (const b of [...blocks].sort((a, c) => toMin(a.start) - toMin(c.start))) {
      const bs = toMin(b.start), be = toMin(b.end);
      if (be <= cur) continue;
      if (bs - cur >= need) return cur;
      cur = Math.max(cur, be);
    }
    return hi - cur >= need ? cur : null;
  }
  const course = (id) => S.courses.find((c) => c.id === id);
  function validate(b) {
    checkDate(b.date);
    if (toMin(b.end) <= toMin(b.start)) throw new OpError('Ende muss nach dem Start liegen.');
    if (b.course_id && !course(b.course_id)) throw new OpError(`Unbekanntes Fach: ${b.course_id}`);
    if (!ACT[b.activity]) throw new OpError(`Unbekannter Aktivitätstyp ${b.activity}`);
    b.start = hhmm(toMin(b.start)); b.end = hhmm(toMin(b.end));
  }
  function toBacklog(b) {
    if (b.todo_id) return;
    S.todos.push({ id: nextId(S.todos), course_id: b.course_id, title: b.title || ACT[b.activity], activity: b.activity, est_min: dur(b),
      note: `${b.note || ''}\n(ursprünglich ${b.date} ${b.start})`.trim(), file_id: b.file_id, priority: 1, done: 0, created_at: new Date().toISOString() });
  }
  function stats(start, end) {
    const out = { start, end, total: { planned: 0, done: 0 }, courses: {}, activities: {} };
    for (const b of S.blocks) {
      if (b.date < start || b.date > end || b.activity === 'buffer') continue;
      const m = dur(b);
      for (const [bucket, key] of [[out.courses, b.course_id || '_'], [out.activities, b.activity]]) {
        const e = bucket[key] ||= { planned: 0, done: 0 };
        e.planned += m; if (b.done) e.done += m;
      }
      out.total.planned += m; if (b.done) out.total.done += m;
    }
    return out;
  }
  const fileRow = (f) => ({ ...f, kind_label: S.kinds[f.kind] || f.kind, path: f.rel_path,
    answer_count: S.links.filter((l) => l.src_id === f.id).length });
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const OPS = {
    'courses.list': () => [...S.courses].sort((a, b) => a.sort - b.sort),
    'courses.update': ({ id, ...v }) => write(`Fach ${id} geändert`, () => Object.assign(course(id), Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)))),
    'planner.meta': () => ({ activities: ACT, day_kinds: KINDS_DAY }),
    'library.kinds': () => S.kinds,
    'system.version': () => ({ version: String(S.version) }),
    'system.settings': () => ({ ...S.settings, lan_url: 'http://mac.local:8765/', project_dir: '~/Developer/Formelfreund/PruefungsCockpit', op_count: 43, data_dir: '–', db_path: '(Demo: nichts wird gespeichert)', last_backup: null }),
    'system.update_settings': (v) => write('Einstellungen geändert', () => Object.assign(S.settings, Object.fromEntries(Object.entries(v).filter(([k, x]) => x != null && k !== 'regenerate_token')))),
    'system.backup': () => { throw new OpError('In der Demo gibt es keine Backups.'); },
    'system.history': ({ limit = 50 } = {}) => S.history.slice(0, limit),
    'system.undo': ({ batch } = {}) => {
      if (!S.undo.length) return { undone: null, message: 'Nichts zum Rückgängigmachen.' };
      if (batch && batch !== String(S.undo.length)) throw new OpError('In der Demo lässt sich nur die letzte Änderung zurücknehmen.');
      const u = S.undo.pop();
      Object.assign(S, clone(u.before));
      const h = S.history.find((x) => !x.undone); if (h) h.undone = true;
      S.version++;
      return { undone: String(S.undo.length + 1), summary: u.summary };
    },

    'overview.dashboard': () => {
      const td = today();
      const start = S.meta.study_start;
      const last = S.courses.map((c) => c.exam_date).sort().at(-1);
      const total = Math.round((parse(last) - parse(start)) / 864e5) + 1;
      let phase;
      if (td < start) phase = { name: 'Vorlesungszeit', detail: `Lernphase beginnt in ${Math.round((parse(start) - parse(td)) / 864e5)} Tagen`, day: 0, of: total };
      else if (td <= last) { const n = Math.round((parse(td) - parse(start)) / 864e5) + 1; phase = { name: 'Lernphase', detail: `Tag ${n} von ${total}`, day: n, of: total }; }
      else phase = { name: 'Geschafft', detail: 'Alle Prüfungen vorbei', day: total, of: total };
      const todos = S.todos.filter((t) => !t.done).sort((a, b) => a.priority - b.priority);
      const sched = new Set(S.blocks.map((b) => b.todo_id).filter(Boolean));
      const courses = OPS['courses.list']().map((c) => {
        const cb = S.blocks.filter((b) => b.course_id === c.id && b.activity !== 'buffer');
        const files = {};
        for (const f of S.files) if (f.course_id === c.id && !f.hidden) files[f.kind] = (files[f.kind] || 0) + 1;
        return { ...c, exam_datetime: `${c.exam_date}T${c.exam_start}:00`, days_left: Math.round((parse(c.exam_date) - parse(td)) / 864e5),
          minutes_planned: cb.reduce((s, b) => s + dur(b), 0), minutes_done: cb.filter((b) => b.done).reduce((s, b) => s + dur(b), 0),
          todos_open: todos.filter((t) => t.course_id === c.id).length, files };
      });
      const up = courses.filter((c) => c.days_left >= 0).sort((a, b) => a.days_left - b.days_left);
      return { today: td, display_name: S.settings.display_name, phase, timeline: { start, end: last, lectures_end: S.meta.lectures_end },
        day: S.days.find((d) => d.date === td) || null,
        today_blocks: S.blocks.filter((b) => b.date === td).sort((a, b) => a.start.localeCompare(b.start)),
        courses, next_exam: up[0] || null, todos: todos.slice(0, 12).map((t) => ({ ...t, scheduled: sched.has(t.id) })), todos_open: todos.length };
    },
    'planner.calendar': () => S.days.map((d) => {
      const bl = S.blocks.filter((b) => b.date === d.date);
      const per = {};
      for (const b of bl) { if (b.activity === 'buffer') continue; const e = per[b.course_id || '_'] ||= { planned: 0, done: 0 }; e.planned += dur(b); if (b.done) e.done += dur(b); }
      return { ...d, courses: per, block_count: bl.length, done_count: bl.filter((b) => b.done).length };
    }),
    'planner.day': ({ date }) => {
      checkDate(date);
      const day = S.days.find((d) => d.date === date) || { date, kind: 'study', start: '08:30', end: '18:30', note: '', review: '' };
      return { ...day, blocks: S.blocks.filter((b) => b.date === date).sort((a, b) => a.start.localeCompare(b.start))
        .map((b) => ({ ...b, file_name: S.files.find((f) => f.id === b.file_id)?.name || null })) };
    },
    'planner.week': ({ date }) => {
      const d = parse(checkDate(date)); const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      return stats(isoOf(mon), isoOf(sun));
    },
    'planner.stats': ({ start, end }) => stats(start, end),
    'planner.set_day': ({ date, ...v }) => write(`Tag ${date} geändert`, () => {
      checkDate(date);
      if (v.kind && !KINDS_DAY[v.kind]) throw new OpError('Unbekannte Tagesart');
      const day = ensureDay(date);
      for (const k of ['kind', 'start', 'end', 'note', 'review']) if (v[k] != null) day[k] = (k === 'start' || k === 'end') ? hhmm(toMin(v[k])) : v[k];
      return day;
    }),
    'planner.add_block': (a) => {
      const b = { id: nextId(S.blocks), done: 0, course_id: null, activity: 'review', title: '', note: '', todo_id: null, file_id: null, ref: '', ...a };
      validate(b);
      return write(`Block am ${b.date} angelegt`, () => { ensureDay(b.date); S.blocks.push(b); return b; });
    },
    'planner.update_block': ({ id, done, ...v }) => {
      const b = S.blocks.find((x) => x.id === id);
      if (!b) throw new OpError(`Block ${id} gibt es nicht.`);
      const nb = { ...b, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)) };
      if (done != null) nb.done = done ? 1 : 0;
      validate(nb);
      return write('Block geändert', () => {
        Object.assign(b, nb); ensureDay(b.date);
        if (done != null && b.todo_id) { const t = S.todos.find((x) => x.id === b.todo_id); if (t) t.done = b.done; }
        return b;
      });
    },
    'planner.toggle_block': ({ id }) => {
      const b = S.blocks.find((x) => x.id === id);
      if (!b) throw new OpError(`Block ${id} gibt es nicht.`);
      return OPS['planner.update_block']({ id, done: !b.done });
    },
    'planner.delete_block': ({ id }) => write('Block gelöscht', () => { S.blocks = S.blocks.filter((b) => b.id !== id); return { id }; }),
    'planner.move_block': ({ id, date, start }) => {
      const b = S.blocks.find((x) => x.id === id);
      const m = dur(b), day = ensureDay(date);
      const s = start ? toMin(start) : findGap(day, S.blocks.filter((x) => x.date === date && x.id !== id), m);
      if (s == null) throw new OpError(`Am ${date} ist kein freier Platz für ${m} Minuten.`);
      return write(`Block nach ${date} verschoben`, () => Object.assign(b, { date, start: hhmm(s), end: hhmm(s + m) }));
    },
    'planner.list_todos': ({ course_id, include_done = false, unscheduled_only = false } = {}) => {
      let ts = S.todos.filter((t) => (!course_id || t.course_id === course_id) && (include_done || !t.done))
        .sort((a, b) => a.priority - b.priority || a.id - b.id)
        .map((t) => ({ ...t, scheduled: S.blocks.filter((b) => b.todo_id === t.id).map((b) => b.date).sort() }));
      if (unscheduled_only) ts = ts.filter((t) => !t.scheduled.length);
      return ts;
    },
    'planner.add_todo': (a) => {
      if (!a.title || !a.title.trim()) throw new OpError('Titel fehlt.');
      return write('To-do angelegt', () => {
        const t = { id: nextId(S.todos), course_id: null, activity: 'review', est_min: 60, note: '', priority: 2, file_id: null, done: 0, created_at: new Date().toISOString(), ...a };
        S.todos.push(t); return t;
      });
    },
    'planner.update_todo': ({ id, done, ...v }) => write('To-do geändert', () => {
      const t = S.todos.find((x) => x.id === id);
      if (!t) throw new OpError(`To-do ${id} gibt es nicht.`);
      Object.assign(t, Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)));
      if (done != null) t.done = done ? 1 : 0;
      return t;
    }),
    'planner.delete_todo': ({ id }) => write('To-do gelöscht', () => {
      for (const b of S.blocks) if (b.todo_id === id) b.todo_id = null;
      S.todos = S.todos.filter((t) => t.id !== id); return { id };
    }),
    'planner.schedule_todo': ({ todo_id, date, start, minutes }) => {
      checkDate(date);
      const t = S.todos.find((x) => x.id === todo_id);
      if (!t) throw new OpError(`To-do ${todo_id} gibt es nicht.`);
      const m = +(minutes || t.est_min);
      const day = S.days.find((d) => d.date === date) || { start: '08:30', end: '18:30' };
      const s = start ? toMin(start) : findGap(day, S.blocks.filter((b) => b.date === date), m);
      if (s == null) throw new OpError(`Am ${date} ist kein freier Platz für ${m} Minuten.`);
      return write(`To-do am ${date} eingeplant`, () => {
        ensureDay(date);
        const b = { id: nextId(S.blocks), date, start: hhmm(s), end: hhmm(s + m), course_id: t.course_id, activity: t.activity, title: t.title,
          note: t.note, done: 0, todo_id: t.id, file_id: t.file_id, ref: '' };
        S.blocks.push(b); return b;
      });
    },
    'planner.free_day': ({ date, apply = false }) => {
      checkDate(date);
      const lastExam = S.courses.map((c) => c.exam_date).sort().at(-1);
      const days = S.days.filter((d) => d.date > date);
      const byDay = {};
      for (const b of S.blocks) if (b.date > date) (byDay[b.date] ||= []).push({ ...b });
      const open = S.blocks.filter((b) => b.date === date && !b.done).sort((a, b) => a.start.localeCompare(b.start));
      const moves = [], bufChanges = {};
      for (const b of open) {
        if (b.activity === 'buffer') { moves.push({ block: b, action: 'drop', reason: 'Puffer entfällt' }); continue; }
        const m = dur(b);
        const deadline = b.course_id ? course(b.course_id).exam_date : lastExam;
        const cands = days.filter((d) => d.date < deadline && (d.kind === 'study' || d.kind === 'half'));
        let placed = null;
        for (const d of cands) {
          for (const buf of byDay[d.date] || []) {
            if (buf.activity === 'buffer' && !buf.done && dur(buf) >= m) {
              const s = toMin(buf.start);
              placed = { date: d.date, start: hhmm(s), end: hhmm(s + m), via: 'buffer' };
              buf.start = hhmm(s + m); bufChanges[buf.id] = buf; break;
            }
          }
          if (placed) break;
        }
        if (!placed) for (const d of cands) {
          const s = findGap(d, byDay[d.date] || [], m);
          if (s != null) { placed = { date: d.date, start: hhmm(s), end: hhmm(s + m), via: 'gap' }; break; }
        }
        if (placed) { (byDay[placed.date] ||= []).push({ ...b, ...placed }); moves.push({ block: b, action: 'move', ...placed }); }
        else moves.push({ block: b, action: 'backlog', reason: 'kein Platz vor der Prüfung' });
      }
      const preview = { date, applied: false, moves: moves.map((m) => ({
        block_id: m.block.id, title: m.block.title || ACT[m.block.activity], course_id: m.block.course_id,
        from: `${date} ${m.block.start}–${m.block.end}`, action: m.action,
        to: m.action === 'move' ? `${m.date} ${m.start}–${m.end}` : null, via: m.via || null, reason: m.reason || null })) };
      if (!apply) return preview;
      write(`${date} freigegeben, Blöcke umverteilt`, () => {
        ensureDay(date).kind = 'free';
        for (const m of moves) {
          if (m.action === 'move') Object.assign(S.blocks.find((x) => x.id === m.block.id), { date: m.date, start: m.start, end: m.end });
          else { if (m.action === 'backlog') toBacklog(m.block); S.blocks = S.blocks.filter((x) => x.id !== m.block.id); }
        }
        for (const buf of Object.values(bufChanges)) {
          if (dur(buf) <= 0) S.blocks = S.blocks.filter((x) => x.id !== buf.id);
          else S.blocks.find((x) => x.id === buf.id).start = buf.start;
        }
      });
      preview.applied = true;
      return preview;
    },

    'library.status': () => {
      const counts = {};
      for (const f of S.files) if (!f.hidden) { const k = `${f.course_id}|${f.kind}`; counts[k] = (counts[k] || 0) + 1; }
      return { status: { running: false, total: S.files.length, done: S.files.length, result: { errors: [] } },
        counts: Object.entries(counts).map(([k, n]) => ({ course_id: k.split('|')[0], kind: k.split('|')[1], n })),
        materials_root: S.settings.materials_root, materials_root_exists: true };
    },
    'library.reindex': () => ({ started: true }),
    'library.list_files': ({ course_id, kind, week, name_contains, include_hidden = false } = {}) => S.files
      .filter((f) => (!course_id || f.course_id === course_id) && (!kind || f.kind === kind) && (week == null || f.week === week)
        && (!name_contains || f.name.toLowerCase().includes(name_contains.toLowerCase())) && (include_hidden || !f.hidden))
      .map(fileRow),
    'library.get_file': ({ id }) => {
      const f = S.files.find((x) => x.id === id);
      if (!f) throw new OpError(`Datei ${id} gibt es nicht.`);
      const ans = S.links.filter((l) => l.src_id === id).map((l) => ({ ...fileRow(S.files.find((x) => x.id === l.dst_id)), link_kind: l.kind, link_auto: l.auto }));
      const to = S.links.filter((l) => l.dst_id === id).map((l) => ({ ...fileRow(S.files.find((x) => x.id === l.src_id)), link_kind: l.kind }));
      return { ...fileRow(f), answers: ans, answers_to: to };
    },
    'library.search': ({ query, course_id, kind, limit = 40 }) => {
      const toks = norm(query || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      if (!toks.length) return [];
      const out = [];
      for (const p of S.pages) {
        const f = S.files.find((x) => x.id === p.file_id);
        if (!f || f.hidden || (course_id && f.course_id !== course_id) || (kind && f.kind !== kind)) continue;
        const words = p.text.split(/(\s+)/);
        const hit = (w) => toks.some((t) => norm(w).replace(/[^\p{L}\p{N}]/gu, '').startsWith(t));
        if (!toks.every((t) => words.some((w) => norm(w).replace(/[^\p{L}\p{N}]/gu, '').startsWith(t)))) continue;
        const first = words.findIndex(hit);
        const from = Math.max(0, first - 12), to = Math.min(words.length, first + 16);
        const snip = (from > 0 ? '… ' : '') + words.slice(from, to).map((w) => (hit(w) ? `[[${w}]]` : w)).join('') + (to < words.length ? ' …' : '');
        out.push({ file_id: f.id, page: p.page, snippet: snip, name: f.name, kind: f.kind, kind_label: S.kinds[f.kind], course_id: f.course_id,
          week: f.week, year: f.year, semester: f.semester, rel_path: f.rel_path });
      }
      return out.slice(0, limit);
    },
    'library.update_file': ({ id, hidden, tags, ...v }) => write('Datei-Metadaten geändert', () => {
      const f = S.files.find((x) => x.id === id);
      Object.assign(f, Object.fromEntries(Object.entries(v).filter(([, x]) => x != null)));
      if (tags) f.tags = tags;
      if (hidden != null) f.hidden = hidden ? 1 : 0;
      return OPS['library.get_file']({ id });
    }),
    'library.link_files': ({ task_id, answer_id, kind = 'solution' }) => write('Dateien verknüpft', () => {
      S.links = S.links.filter((l) => !(l.src_id === task_id && l.dst_id === answer_id && l.kind === kind));
      S.links.push({ src_id: task_id, dst_id: answer_id, kind, auto: 0 });
      return OPS['library.get_file']({ id: task_id });
    }),
    'library.delete_file': () => { throw new OpError('In der Demo können keine Dateien gelöscht werden.'); },
  };

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const m = /\/api\/ops\/([\w.]+)$/.exec(new URL(url, location.href).pathname);
    if (!m) return realFetch(input, init);
    await ready;
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const op = OPS[m[1]];
    if (!op) return json({ error: `In der Demo nicht verfügbar: ${m[1]}` }, 400);
    try {
      const args = init && init.body ? JSON.parse(init.body) : {};
      return json({ result: clone(op(args) ?? null) });
    } catch (e) {
      return json({ error: e instanceof OpError ? e.message : `Fehler: ${e.message}` }, 400);
    }
  };
})();

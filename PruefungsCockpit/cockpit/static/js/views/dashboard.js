// Start screen: phase, exam band, countdowns, today, open to-dos.
import { useEffect, useState } from 'preact/hooks';
import { html, Icon, Check, Bar, Tex, fmtLong, fmtShort, fmtDM, parseISO, hours, greeting, todayISO, toMin } from '../ui.js';
import { useOp, act } from '../api.js';
import { useApp, courseOf, Link, navigate } from '../store.js';

function useNow(ms = 30000) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, []);
  return now;
}

function Countdown({ target }) {
  const now = useNow(1000);
  const diff = Math.max(0, new Date(target) - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (d >= 2) return html`<div class="hero-num">${d}<small>Tage</small></div>`;
  return html`<div class="hero-num">${d * 24 + h}<small>h</small> ${String(m).padStart(2, '0')}<small>min</small></div>`;
}

/** The signature element: the whole study phase as one band, exams glowing in their course colour. */
function ExamBand({ timeline, courses, today, calendar }) {
  const start = parseISO(timeline.start), end = parseISO(timeline.end);
  const n = Math.round((end - start) / 86400000) + 1;
  const days = Array.from({ length: n }, (_, i) => {
    const d = new Date(start); d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return iso;
  });
  const byDate = Object.fromEntries((calendar || []).map((d) => [d.date, d]));
  const examOf = Object.fromEntries(courses.map((c) => [c.exam_date, c]));
  const maxMin = 8 * 60;
  const ti = days.indexOf(today);
  const pos = (i) => `${((i + 0.5) / n) * 100}%`;
  return html`<div class="band">
    <div class="band-track">
      ${days.map((iso) => {
        const day = byDate[iso] || {};
        const exam = examOf[iso];
        const cls = ['band-day', day.kind, iso < today ? 'past' : '', exam ? 'exam' : ''].join(' ');
        const per = Object.entries(day.courses || {});
        const title = `${fmtShort(iso)}${exam ? ' · Prüfung ' + exam.short : ''}`;
        return html`<div class=${cls} style=${exam ? `--c:${exam.color}` : ''} title=${title}
          onClick=${() => navigate('/planer?d=' + iso)}>
          ${!exam && per.map(([cid, v]) => html`<i style="--c:${courseOf(courses, cid === '_' ? null : cid).color};height:${Math.min(100, (v.planned / maxMin) * 100)}%"></i>`)}
        </div>`;
      })}
    </div>
    ${ti >= 0 && html`<div class="band-today" style="left:calc(${pos(ti)} - 1px)"></div>`}
    <div class="band-labels">
      <span style="left:0;transform:none"><b>Start</b>${fmtDM(timeline.start)}</span>
      ${courses.map((c, k) => {
        const i = days.indexOf(c.exam_date);
        const low = k % 2 === 1;
        return i >= 0 && html`<span class=${low ? 'low' : ''} style="left:${pos(i)};${i === n - 1 ? 'transform:translateX(-100%)' : ''}">
          <b style="color:color-mix(in srgb, ${c.color} 55%, #fff)" title=${fmtDM(c.exam_date)}>${c.short}</b></span>`;
      })}
    </div>
  </div>`;
}

function CourseCard({ c }) {
  const exam = parseISO(c.exam_date);
  const past = c.days_left < 0;
  return html`<${Link} href=${'/bibliothek?course=' + c.id} class="card tint course-card" style="--c:${c.color}">
    <div class="row">
      <div class="course-name"><span class="dot"></span>${c.short}</div>
      <span class="spacer"></span>
      <span class="faint small">${new Intl.DateTimeFormat('de-CH', { weekday: 'short', day: 'numeric', month: 'short' }).format(exam)}</span>
    </div>
    ${past ? html`<div class="hero-num" style="font-size:30px">Geschafft</div>` : html`<${Countdown} target=${c.exam_datetime} />`}
    <div class="stack" style="gap:8px">
      <div class="kv"><span>Lernzeit erledigt</span><span class="tnum">${hours(c.minutes_done)} / ${hours(c.minutes_planned)}</span></div>
      <${Bar} value=${c.minutes_done} max=${c.minutes_planned} label="Lernzeit ${c.short}" />
      <div class="kv faint"><span>${c.exam_start}–${c.exam_end}</span><span>${c.todos_open} offen · ${Object.values(c.files).reduce((a, b) => a + b, 0)} Dateien</span></div>
    </div>
  <//>`;
}

export function Dashboard() {
  const { courses, meta } = useApp();
  const today = todayISO();
  const { data } = useOp('overview.dashboard');
  const cal = useOp('planner.calendar');
  if (!data) return html`<div class="page"></div>`;
  const blocks = data.today_blocks.filter((b) => b.activity !== 'buffer');
  const doneMin = blocks.filter((b) => b.done).reduce((s, b) => s + toMin(b.end) - toMin(b.start), 0);
  const allMin = blocks.reduce((s, b) => s + toMin(b.end) - toMin(b.start), 0);
  const next = data.next_exam;

  return html`<div class="page fade-in">
    <div class="page-head">
      <div>
        <div class="eyebrow">${fmtLong(today)}</div>
        <h1>${greeting()}${data.display_name ? ', ' + data.display_name : ''}</h1>
      </div>
      <div class="row">
        <span class="chip on" style="--c:#fff;cursor:default">${data.phase.name} · ${data.phase.detail}</span>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-head">
        <h2>Prüfungsphase</h2>
        ${next && html`<span class="muted small">Nächste Prüfung: <b style="color:var(--t1)">${next.name}</b> in ${next.days_left} Tagen</span>`}
      </div>
      <${ExamBand} timeline=${data.timeline} courses=${courses} today=${today} calendar=${cal.data} />
    </div>

    <div class="grid cols-4" style="margin-bottom:16px">
      ${data.courses.map((c) => html`<${CourseCard} c=${c} key=${c.id} />`)}
    </div>

    <div class="grid cols-2">
      <div class="card">
        <div class="card-head">
          <h2>Heute</h2>
          <${Link} href=${'/planer?d=' + today} class="btn sm ghost">Im Planer öffnen <${Icon} name="right" /><//>
        </div>
        ${allMin > 0 && html`<div class="stack" style="gap:6px;margin-bottom:8px">
          <div class="kv"><span>${blocks.filter((b) => b.done).length} von ${blocks.length} Blöcken erledigt</span><span class="tnum">${hours(doneMin)} / ${hours(allMin)}</span></div>
          <${Bar} value=${doneMin} max=${allMin} color="#f5f5f7" thick label="Fortschritt heute" />
        </div>`}
        ${blocks.length === 0
          ? html`<div class="empty"><b>Für heute ist nichts geplant</b>${data.day?.kind === 'free' ? 'Heute ist frei. Genieß es.' : 'Lege im Planer Blöcke an.'}</div>`
          : blocks.map((b) => {
            const c = courseOf(courses, b.course_id);
            return html`<div class="block-row ${b.done ? 'done' : ''}" style="--c:${c.color}" key=${b.id}>
              <${Check} on=${b.done} onClick=${() => act('planner.toggle_block', { id: b.id })} />
              <span class="time">${b.start}–${b.end}</span>
              <div class="stack" style="gap:2px;min-width:0">
                <${Tex} class="title" text=${b.title || '—'} />
                <span class="tiny faint">${c.short} · ${meta.activities[b.activity] || b.activity}</span>
              </div>
            </div>`;
          })}
      </div>

      <div class="card">
        <div class="card-head">
          <h2>Offene To-dos</h2>
          <span class="faint small">${data.todos_open} insgesamt</span>
        </div>
        ${data.todos.length === 0
          ? html`<div class="empty"><b>Keine offenen To-dos</b>Im Planer kannst du pro Fach einen Backlog anlegen.</div>`
          : data.todos.map((t) => {
            const c = courseOf(courses, t.course_id);
            return html`<div class="block-row" style="--c:${c.color}" key=${t.id}>
              <${Check} on=${false} onClick=${() => act('planner.update_todo', { id: t.id, done: true }, { toast: 'To-do erledigt' })} />
              <span class="vbar"></span>
              <div class="stack" style="gap:2px;min-width:0;flex:1">
                <${Tex} class="title" text=${t.title} />
                <span class="tiny faint">${c.short} · ${Math.round(t.est_min)} min${t.scheduled ? ' · eingeplant' : ''}</span>
              </div>
            </div>`;
          })}
      </div>
    </div>
  </div>`;
}

// File viewer: PDF.js for PDFs (lazy page rendering), plain text, images.
import { useEffect, useRef, useState } from 'preact/hooks';
import { html, Icon } from './ui.js';
import { fileURL } from './store.js';

let pdfjsPromise = null;
function pdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(new URL('../vendor/pdf.min.mjs', import.meta.url).href).then((m) => {
      m.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
      return m;
    });
  }
  return pdfjsPromise;
}

const TEXT = ['tex', 'md', 'txt', 'java', 'py', 'c', 'cpp', 'json', 'csv'];
const IMG = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'heic'];

function PdfPages({ url, zoom, dark }) {
  const box = useRef();
  const [err, setErr] = useState(null);
  useEffect(() => {
    let cancelled = false, doc = null, observer = null;
    const el = box.current;
    el.innerHTML = '';
    setErr(null);
    (async () => {
      try {
        const lib = await pdfjs();
        doc = await lib.getDocument({ url, isEvalSupported: false }).promise;
        if (cancelled) return;
        const width = Math.max(320, el.clientWidth - 28) * zoom;
        const first = await doc.getPage(1);
        const vp1 = first.getViewport({ scale: 1 });
        const scale = width / vp1.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const holders = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const ph = document.createElement('div');
          ph.className = 'pg';
          ph.style.width = `${width}px`;
          ph.style.height = `${vp1.height * scale}px`;
          ph.dataset.page = i;
          el.appendChild(ph);
          holders.push(ph);
        }
        const render = async (ph) => {
          if (ph.dataset.done) return;
          ph.dataset.done = '1';
          const page = await doc.getPage(Number(ph.dataset.page));
          const vp = page.getViewport({ scale: scale * dpr });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width; canvas.height = vp.height;
          canvas.style.width = `${vp.width / dpr}px`;
          canvas.setAttribute('aria-label', `Seite ${ph.dataset.page}`);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          if (cancelled) return;
          ph.replaceWith(canvas);
        };
        observer = new IntersectionObserver((entries) => {
          entries.forEach((e) => e.isIntersecting && render(e.target));
        }, { root: el.parentElement, rootMargin: '800px 0px' });
        holders.forEach((h) => observer.observe(h));
      } catch (e) {
        if (!cancelled) setErr(e.message || String(e));
      }
    })();
    return () => { cancelled = true; observer?.disconnect(); doc?.destroy(); };
  }, [url, zoom]);
  return html`<div>
    ${err && html`<div class="empty"><b>PDF konnte nicht geladen werden</b>${err}</div>`}
    <div ref=${box} class=${dark ? 'darkpages' : ''}></div>
  </div>`;
}

function TextFile({ url }) {
  const [text, setText] = useState('');
  useEffect(() => { fetch(url).then((r) => r.text()).then(setText); }, [url]);
  return html`<pre>${text}</pre>`;
}

export function FileView({ file, dark, zoom = 1 }) {
  if (!file) return null;
  const url = fileURL(file.id);
  if (file.cloud_only) {
    return html`<div class="empty"><b>Noch in iCloud</b>Die Datei ist noch nicht auf den Mac geladen. Das Cockpit hat den Download angestoßen; danach neu indexieren.</div>`;
  }
  if (file.ext === 'pdf') return html`<div class=${dark ? 'darkpages' : ''}><${PdfPages} url=${url} zoom=${zoom} dark=${dark} /></div>`;
  if (TEXT.includes(file.ext)) return html`<${TextFile} url=${url} />`;
  if (IMG.includes(file.ext)) return html`<img src=${url} alt=${file.name} />`;
  return html`<div class="empty"><b>Keine Vorschau</b><a class="btn sm" href=${url} target="_blank" rel="noopener"><${Icon} name="open" /> Öffnen</a></div>`;
}

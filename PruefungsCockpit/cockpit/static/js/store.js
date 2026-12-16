// Global app state: courses, labels, navigation.
import { createContext, h } from 'preact';
import { useContext } from 'preact/hooks';

export const AppCtx = createContext({ courses: [], meta: {}, kinds: {} });
export const useApp = () => useContext(AppCtx);

export function courseOf(courses, id) {
  return courses.find((c) => c.id === id) || { id: null, short: 'Allgemein', name: 'Allgemein', color: '#8E8E93' };
}

// In the static demo the route lives in memory (no server to answer deep links).
const DEMO = !!window.COCKPIT_DEMO;
let memLoc = '/';
export const currentLoc = () => (DEMO ? memLoc : location.pathname + location.search);

export function navigate(path) {
  if (currentLoc() === path) return;
  if (DEMO) memLoc = path; else history.pushState({}, '', path);
  dispatchEvent(new PopStateEvent('popstate'));
}

/** URL of a file's raw content (the demo serves bundled copies). */
export const fileURL = (id) => (window.COCKPIT_FILE_URL ? window.COCKPIT_FILE_URL(id) : `/api/files/${id}/raw`);

export function Link({ href, children, ...rest }) {
  const onClick = (e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); navigate(href); } };
  return h('a', { href, onClick, ...rest }, children);
}

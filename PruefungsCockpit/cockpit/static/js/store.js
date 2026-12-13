// Global app state: courses, labels, navigation.
import { createContext, h } from 'preact';
import { useContext } from 'preact/hooks';

export const AppCtx = createContext({ courses: [], meta: {}, kinds: {} });
export const useApp = () => useContext(AppCtx);

export function courseOf(courses, id) {
  return courses.find((c) => c.id === id) || { id: null, short: 'Allgemein', name: 'Allgemein', color: '#8E8E93' };
}

export function navigate(path) {
  if (location.pathname + location.search === path) return;
  history.pushState({}, '', path);
  dispatchEvent(new PopStateEvent('popstate'));
}

export function Link({ href, children, ...rest }) {
  const onClick = (e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); navigate(href); } };
  return h('a', { href, onClick, ...rest }, children);
}

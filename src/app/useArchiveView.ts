import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const defaults = { query: '', year: '', kind: '', member: '', progress: '', order: 'asc', filtersOpen: false };
type Filters = typeof defaults;
type View = { filters: Filters; scrollY: number };

// Each history entry can have separate views for several groups. Keep them on
// that entry so browser Back/Forward and a reload restore the same list.
function savedView(groupId: string): View {
  const saved = window.history.state?.archiveViews?.[groupId];
  return { filters: { ...defaults, ...saved?.filters }, scrollY: saved?.scrollY ?? 0 };
}

export function useArchiveView(groupId: string) {
  const { key } = useLocation();
  const [filters, setFilters] = useState(() => savedView(groupId).filters);

  useLayoutEffect(() => {
    window.scrollTo(0, savedView(groupId).scrollY);
  }, [groupId, key]);

  useLayoutEffect(() => {
    let timer: number | undefined;
    function save() {
      const state = window.history.state;
      if ((state?.key ?? 'default') !== key) return;
      const view = { filters, scrollY: window.scrollY };
      window.history.replaceState({ ...state, archiveViews: { ...state?.archiveViews, [groupId]: view } }, '');
    }
    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 180);
    }
    // Capture before a link pushes the next entry. The debounce keeps regular
    // scroll and search input well below the browser's history-write rate limit.
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('click', save, true);
    window.addEventListener('pagehide', save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('click', save, true);
      window.removeEventListener('pagehide', save);
    };
  }, [groupId, filters, key]);

  function update(next: Partial<Filters>) {
    setFilters(previous => ({ ...previous, ...next }));
  }
  function clear() {
    update({ query: '', year: '', kind: '', member: '', progress: '' });
  }
  return { filters, update, clear };
}

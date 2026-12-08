import {useEffect, useState} from 'react';
type Engine = typeof import('./content/search');
/** Load the full local search/FAQ corpus only when the visitor opens a search surface. */
export function useSearchEngine(open: boolean) {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open || engine) return;
    let active = true;
    import('./content/search').then(module => { if (active) {setEngine(module);setFailed(false);} }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [open, engine]);
  return {engine, failed};
}

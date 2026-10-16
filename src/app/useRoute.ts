import { useEffect, useState } from 'react';

export function useRoute() {
  const [path, setPath] = useState(() =>
    window.location.pathname === '/' ? '/dashboard' : window.location.pathname,
  );
  useEffect(() => {
    const onPop = () =>
      setPath(window.location.pathname === '/' ? '/dashboard' : window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = (next: string) => {
    if (next !== window.location.pathname + window.location.search)
      window.history.pushState({}, '', next);
    setPath(new URL(next, window.location.origin).pathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return { path, navigate };
}

import { useEffect, useRef } from 'react';

/** Calls cb whenever the returned element scrolls into view (used for infinite scroll). */
export function useOnVisible(cb: () => void, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const cbRef = useRef(cb);
  cbRef.current = cb;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const obs = new IntersectionObserver(([entry]) => entry?.isIntersecting && cbRef.current(), { rootMargin: '300px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [enabled]); // re-arms after each page load, so a still-visible sentinel triggers the next fetch

  return ref;
}
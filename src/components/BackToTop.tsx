import { memo, useEffect, useRef, useState } from 'react';
import { t } from '../lib/core';

const BackToTop = memo(function BackToTop() {
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);
  const scrollToTop = () => {
    const reduce = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y <= 40) {
        if (visibleRef.current) {
          visibleRef.current = false;
          setVisible(false);
        }
        return;
      }
      if (visibleRef.current) return;
      const doc = document.documentElement;
      if (doc.scrollHeight > window.innerHeight + 20) {
        visibleRef.current = true;
        setVisible(true);
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="ss-fab ss-back-top"
      title={t('backToTop')}
      aria-label={t('backToTop')}
      onClick={scrollToTop}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
});

export default BackToTop;

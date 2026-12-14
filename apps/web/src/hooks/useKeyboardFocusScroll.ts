import { useEffect } from 'react';

export function useKeyboardFocusScroll() {
  useEffect(() => {
    const handleFocus = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
      }
    };
    window.addEventListener('focusin', handleFocus);
    return () => window.removeEventListener('focusin', handleFocus);
  }, []);
}

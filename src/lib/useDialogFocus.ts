import { useEffect, type RefObject } from 'react';

/**
 * 弹窗统一行为：锁定背景滚动、初始聚焦、Tab 焦点循环、Esc 关闭、关闭后恢复焦点。
 */
export function useDialogFocus(
  panelRef: RefObject<HTMLElement>,
  onClose: () => void,
  initialFocusRef?: RefObject<HTMLElement>
): void {
  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.classList.add('ss-lock');
    const target = initialFocusRef?.current || panelRef.current;
    try { target?.focus(); } catch { /* ignore */ }

    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        onClose();
        return;
      }
      if (ev.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) {
        ev.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (ev.shiftKey) {
        if (active === first || !panel.contains(active)) {
          ev.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        ev.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('ss-lock');
      if (prev && prev.isConnected) {
        try { prev.focus(); } catch { /* ignore */ }
      }
    };
  }, [panelRef, onClose, initialFocusRef]);
}

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { focusRing } from './ui';

// Bottom sheet on phones, centred panel from md. Escape and the scrim close it; page scroll
// is locked while open; focus moves into the sheet and returns to the opener on close.
const TablesideSheet = ({ title, subtitle, onClose, footer, children }) => {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <div
        className="absolute inset-0 bg-[var(--color-overlay-darker)] motion-safe:animate-[tt-fade_200ms_ease-out]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex max-h-[88dvh] w-full flex-col rounded-t-2xl border border-site-line bg-site-bg text-site-fg outline-none md:shadow-2xl motion-safe:animate-[tt-rise_260ms_cubic-bezier(0.22,1,0.36,1)] md:max-w-lg md:rounded-2xl"
      >
        <div className="flex items-start gap-3 border-b border-site-line px-5 pb-3 pt-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-xl leading-tight">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-site-fg-2">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-site-fg-2 transition-colors hover:bg-site-bg-3 hover:text-site-fg ${focusRing}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && (
          <div className="border-t border-site-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {footer}
          </div>
        )}
      </div>
      <style>{`
        @keyframes tt-fade { from { opacity: 0 } }
        @keyframes tt-rise { from { opacity: 0; transform: translateY(24px) } }
      `}</style>
    </div>
  );
};

export default TablesideSheet;

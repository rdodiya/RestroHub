import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

const GAP = 8;

/**
 * Info button next to a form label that shows a short hint.
 * Opens on hover and keyboard focus, toggles on click/tap, closes on leave, blur,
 * Escape (without closing a surrounding modal), outside tap and scroll.
 * The bubble is always in the DOM so inputs can point at it with aria-describedby={id}.
 * It is portalled to <body> and placed with fixed coordinates, so modal overflow or
 * transforms never clip it; it flips below the trigger when there is no room above.
 */
export default function FieldHint({ id, text, label, align = 'start' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const bubbleRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);

  useLayoutEffect(() => {
    if (!open) return;
    const t = triggerRef.current.getBoundingClientRect();
    const b = bubbleRef.current;
    const w = b.offsetWidth;
    const h = b.offsetHeight;
    const wanted = align === 'end' ? t.right - w : t.left;
    const left = Math.max(GAP, Math.min(wanted, window.innerWidth - w - GAP));
    const top = t.top - h - GAP >= GAP ? t.top - h - GAP : t.bottom + GAP;
    setPos({ left, top });
  }, [open, align, text]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    const onDown = (e) => {
      if (!triggerRef.current?.contains(e.target)) close();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open, close]);

  const shown = open && pos;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`About ${label}`}
        aria-expanded={open}
        aria-controls={id}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && close()}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOpen(true)}
        onBlur={close}
        onClick={() => setOpen((v) => !v)}
        className="-m-2 inline-flex items-center rounded-full p-2 align-middle text-fg-3 transition-colors duration-150 ease-ui hover:text-fg-2"
      >
        <Info size={16} aria-hidden="true" />
      </button>
      {createPortal(
        <span
          ref={bubbleRef}
          id={id}
          role="tooltip"
          style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0 }}
          className={`app-ui font-ui pointer-events-none fixed z-[60] w-max max-w-[16rem] rounded-lg bg-fg px-3 py-2 text-xs font-normal normal-case leading-snug tracking-normal text-canvas shadow-pop ${
            shown ? 'visible opacity-100 animate-fade-up' : 'invisible opacity-0'
          }`}
        >
          {text}
        </span>,
        document.body
      )}
    </>
  );
}

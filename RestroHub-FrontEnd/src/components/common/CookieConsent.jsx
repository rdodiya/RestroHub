import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getStorage, readConsent, writeConsent } from '../../utils/consent';
import { initAnalytics } from '../../utils/analytics';

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID;

export default function CookieConsent() {
  const [choice, setChoice] = useState(() => (GA_ID ? readConsent(getStorage(window)) : 'denied'));

  if (choice === 'granted') initAnalytics(window, document, GA_ID);
  if (choice) return null;

  const decide = (value) => {
    writeConsent(getStorage(window), value);
    setChoice(value);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="app-ui font-ui fixed inset-x-0 bottom-0 z-50 animate-fade-up border-t border-line bg-raised p-4 shadow-pop"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-fg-2">
          We use cookies for anonymous analytics to improve Restroly. See our{' '}
          <Link
            to="/privacy-policy"
            className="font-medium text-accent-ink underline underline-offset-2"
          >
            Privacy Policy
          </Link>
          .
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => decide('denied')}
            className="btn-press rounded-lg border border-line-strong bg-raised px-4 py-2 text-sm font-semibold text-fg hover:bg-surface-2"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => decide('granted')}
            className="btn-press rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

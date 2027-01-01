/**
 * WebsiteHeader.jsx
 * Path: src/components/admin/marketing/website/WebsiteHeader.jsx
 *
 * CHANGES FROM ORIGINAL:
 *  1. Save button shows a success toast / green flash after a successful save.
 *  2. Error state shown inline if save fails.
 *  3. onSave prop is now async-aware (Website.jsx passes an async function).
 */

import { useState } from 'react';
import { Save, Globe, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const WebsiteHeader = ({ onSave }) => {
  const [status, setStatus] = useState('idle'); // idle | saving | success | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = async () => {
    try {
      setStatus('saving');
      setErrorMsg('');
      await onSave?.();
      setStatus('success');
      setTimeout(() => setStatus('idle'), 3000);
    } catch (err) {
      console.error('Save failed:', err);
      setErrorMsg(err?.message || 'Save failed. Please try again.');
      setStatus('error');
      setTimeout(() => setStatus('idle'), 4000);
    }
  };

  const btnStyle = {
    idle: 'bg-rail text-rail-fg border-transparent hover:bg-rail-2 shadow-card',
    saving: 'bg-rail text-rail-fg border-transparent cursor-not-allowed opacity-75',
    success: 'bg-turq-soft text-turq-ink border-turq/30',
    error: 'bg-danger text-canvas border-transparent',
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      {/* Left */}
      <div>
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-accent-soft p-2 text-accent-ink">
            <Globe className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
            Website customization
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-fg-3">
          Configure colors, typography, brand sections, and preview the live restaurant site
        </p>
        {status === 'error' && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </p>
        )}
      </div>

      {/* Right */}
      <button
        onClick={handleSave}
        disabled={status === 'saving'}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium btn-press disabled:opacity-50 sm:w-auto ${btnStyle[status]}`}
      >
        {status === 'saving' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-turq" />
            Saving changes
          </>
        ) : status === 'success' ? (
          <>
            <CheckCircle className="h-4 w-4" />
            Saved
          </>
        ) : status === 'error' ? (
          <>
            <AlertCircle className="h-4 w-4" />
            Retry save
          </>
        ) : (
          <>
            <Save className="h-4 w-4 text-turq" strokeWidth={1.75} />
            Save changes
          </>
        )}
      </button>
    </div>
  );
};

export default WebsiteHeader;

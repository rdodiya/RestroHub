import { useState } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import QRCode from 'react-qr-code';
import api from '@services/common/api';

const UPITestModal = ({ isOpen, onClose, link }) => {
  const [testStatus, setTestStatus] = useState('idle'); // idle | loading | success | failed

  if (!link) return null;

  const upiUrl = `upi://pay?pa=${encodeURIComponent(link.upiId)}&pn=RestroHub&am=1.00&cu=INR&tn=${encodeURIComponent('Test Payment for ' + (link.name || 'RestroHub'))}`;

  const handleVerify = async () => {
    try {
      setTestStatus('loading');
      const res = await api.post('/secure/api/v1/upi-links/verify', { linkId: link.id });
      if (res.data?.success || res.data?.status === 'VERIFIED') {
        setTestStatus('success');
      } else {
        setTestStatus('failed');
      }
    } catch (err) {
      console.error('Test verification failed:', err);
      setTestStatus('failed');
    }
  };

  const handleClose = () => {
    setTestStatus('idle');
    onClose();
  };

  return (
    <Dialog open={isOpen} onClose={handleClose} className="app-ui font-ui relative z-50 text-fg">
      <div className="fixed inset-0 bg-scrim/60" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="
            w-full max-w-sm overflow-hidden rounded-2xl
            border border-line bg-raised shadow-pop animate-fade-up
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <Dialog.Title className="text-lg font-bold text-fg">Test Payment — ₹1</Dialog.Title>
            <button
              onClick={handleClose}
              className="
                inline-flex h-8 w-8 items-center justify-center
                rounded-lg text-fg-3 hover:bg-surface-2 hover:text-fg-2 btn-press
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="px-5 py-6 text-center sm:px-6 sm:py-8">
            {/* UPI Link Info */}
            <div
              className="
                mb-5 inline-flex items-center gap-2 rounded-full
                bg-surface px-3 py-1.5
              "
            >
              <span className="text-xs font-medium text-fg-3">Testing:</span>
              <span className="text-xs font-semibold text-fg">{link.upiId}</span>
            </div>

            {/* QR Code */}
            {/* QR stays dark-on-white in both themes so it scans; the white frame is its quiet zone */}
            {/* theme-allow: qr-color */}
            <div className="mx-auto inline-flex items-center justify-center rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
              <QRCode value={upiUrl} size={180} level="H" />
            </div>

            {/* Instructions */}
            <p className="mt-4 text-sm font-medium text-fg-2">Scan with any UPI app to test</p>

            {/* UPI URL */}
            <a
              href={upiUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="
                mx-auto mt-3 flex max-w-xs items-center justify-center
                gap-1.5 rounded-lg bg-accent-soft hover:bg-accent-line/40 px-3 py-2
                text-accent-ink transition-colors
              "
              title="Click to open in UPI App"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-accent-ink" />
              <p className="truncate text-xs font-medium">{link.upiId}</p>
            </a>

            {/* Status Messages */}
            {testStatus === 'loading' && (
              <div className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-accent-soft p-3">
                <Loader2 className="h-4 w-4 animate-spin text-accent-ink" />
                <span className="text-sm font-medium text-accent-ink">Waiting for payment...</span>
              </div>
            )}

            {testStatus === 'success' && (
              <div className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-ok-bg p-3">
                <CheckCircle2 className="h-4 w-4 text-ok" />
                <span className="text-sm font-medium text-ok">
                  Payment received! UPI link is working.
                </span>
              </div>
            )}

            {testStatus === 'failed' && (
              <div className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-danger-bg p-3">
                <AlertCircle className="h-4 w-4 text-danger" />
                <span className="text-sm font-medium text-danger">
                  Payment not detected. Please try again.
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 border-t border-line px-5 py-4">
            <button
              onClick={handleClose}
              className="
                flex-1 rounded-lg border border-line px-4 py-2.5
                text-sm font-medium text-fg-2
                hover:bg-surface-2 btn-press
              "
            >
              Close
            </button>

            {testStatus === 'idle' && (
              <button
                onClick={handleVerify}
                className="
                  flex-1 inline-flex items-center justify-center gap-2
                  rounded-lg bg-accent-soft px-4 py-2.5
                  text-sm font-medium text-accent-ink
                  border border-accent-line
                  hover:bg-accent-line/40 btn-press
                "
              >
                <CheckCircle2 className="h-4 w-4" />
                I've Paid — Verify
              </button>
            )}

            {testStatus === 'failed' && (
              <button
                onClick={handleVerify}
                className="
                  flex-1 inline-flex items-center justify-center gap-2
                  rounded-lg bg-accent-soft px-4 py-2.5
                  text-sm font-medium text-accent-ink
                  border border-accent-line
                  hover:bg-accent-line/40 btn-press
                "
              >
                Retry Verification
              </button>
            )}
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default UPITestModal;

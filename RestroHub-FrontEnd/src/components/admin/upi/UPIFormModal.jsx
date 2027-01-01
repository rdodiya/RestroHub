import { useState } from 'react';
import { Dialog } from '@headlessui/react';
import FieldHint from '@components/common/FieldHint';
import { X, Loader2, CreditCard, Info, AlertCircle } from 'lucide-react';
import api from '@services/common/api';
import toast from 'react-hot-toast';

const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

const UPIFormModal = ({ isOpen, branchId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({ name: '', upiId: '', isDefault: false });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};

    const trimmedName = formData.name?.trim() || '';
    if (!trimmedName) {
      errs.name = 'Account name is required';
    }

    const trimmedUpi = formData.upiId?.trim() || '';
    if (!trimmedUpi) {
      errs.upiId = 'UPI ID is required';
    } else if (!UPI_REGEX.test(trimmedUpi)) {
      errs.upiId = 'Enter a valid UPI ID (e.g. restaurant@okicici, merchant@paytm)';
    }

    if (!branchId) {
      setError('Branch information is missing. Please reload the page.');
      return;
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    try {
      setSubmitting(true);
      setFieldErrors({});
      await api.post('/secure/api/v1/upi-links', {
        branchId: Number(branchId),
        name: trimmedName,
        upiId: trimmedUpi,
        isDefault: Boolean(formData.isDefault),
      });

      toast.success('UPI link added successfully!');
      setFormData({ name: '', upiId: '', isDefault: false });
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to create UPI link:', err.response?.data || err);
      const msg =
        err.response?.data?.message ||
        'Failed to add UPI link. Please verify the details and try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setError('');
    setFormData({ name: '', upiId: '', isDefault: false });
    onClose();
  };

  const inputClass = `
    w-full rounded-lg border border-line bg-raised
    px-4 py-2.5 text-sm text-fg placeholder:text-fg-3
    outline-none transition-colors
    focus:border-accent focus:ring-2 focus:ring-accent/20
  `;

  return (
    <Dialog open={isOpen} onClose={handleClose} className="app-ui font-ui relative z-50 text-fg">
      <div className="fixed inset-0 bg-scrim/60" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="
            w-full max-w-md overflow-hidden rounded-2xl
            border border-line bg-raised shadow-pop animate-fade-up
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
                <CreditCard className="h-5 w-5 text-accent-ink" />
              </div>
              <Dialog.Title className="text-lg font-bold text-fg">Add UPI Link</Dialog.Title>
            </div>
            <button
              onClick={handleClose}
              className="
                inline-flex h-8 w-8 items-center justify-center
                rounded-lg text-fg-3 hover:bg-surface-2 hover:text-fg-2 btn-press
                transition-colors
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 px-5 py-5 sm:px-6">
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-danger-line bg-danger-bg p-3 text-xs text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0 text-danger" />
                  <span>{error}</span>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-fg">Account Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={`${fieldErrors.name ? 'border-danger' : 'border-line'} ${inputClass}`}
                  placeholder="e.g., Main Account, PhonePe Merchant"
                  aria-required="true"
                  aria-invalid={fieldErrors.name ? 'true' : 'false'}
                  aria-describedby={fieldErrors.name ? 'err-upi-name' : undefined}
                />
                {fieldErrors.name && (
                  <p id="err-upi-name" className="mt-1.5 text-xs text-danger">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* UPI ID */}
              <div>
                <label htmlFor="upi-id" className="mb-1.5 block text-sm font-medium text-fg">
                  UPI ID{' '}
                  <FieldHint
                    id="hint-upi-id"
                    label="UPI ID"
                    text="Format name@bank, for example restaurant@okicici"
                  />
                </label>
                <input
                  id="upi-id"
                  type="text"
                  value={formData.upiId}
                  onChange={(e) => {
                    setFormData({ ...formData, upiId: e.target.value });
                    setFieldErrors((p) => ({ ...p, upiId: undefined }));
                  }}
                  className={`${fieldErrors.upiId ? 'border-danger' : 'border-line'} ${inputClass}`}
                  placeholder="yourname@paytm or 9876543210@ybl"
                  aria-required="true"
                  aria-invalid={fieldErrors.upiId ? 'true' : 'false'}
                  aria-describedby={['hint-upi-id', fieldErrors.upiId && 'err-upi-id']
                    .filter(Boolean)
                    .join(' ')}
                />
                {fieldErrors.upiId && (
                  <p id="err-upi-id" className="mt-1.5 text-xs text-danger">
                    {fieldErrors.upiId}
                  </p>
                )}
                <p className="mt-1.5 flex items-start gap-1.5 text-xs text-fg-3">
                  <Info className="mt-0.5 h-3 w-3 shrink-0 text-fg-3" />
                  Enter your VPA / UPI ID from GPay, PhonePe, Paytm, BHIM, etc.
                </p>
              </div>

              {/* Is Default Checkbox */}
              <label className="flex items-center gap-2 text-sm text-fg-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="rounded border-line-strong text-accent focus:ring-accent/20 h-4 w-4"
                />
                <span className="font-medium">Set as default payment handle</span>
              </label>

              {/* Info Box */}
              <div
                className="
                  rounded-lg border border-accent-line bg-accent-soft p-3
                "
              >
                <p className="text-xs leading-relaxed text-accent-ink">
                  <strong className="font-semibold">Note:</strong> Setting as default will
                  automatically route all table QR code customer payments to this UPI account.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 border-t border-line px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="
                  flex-1 rounded-lg border border-line px-4 py-2.5
                  text-sm font-medium text-fg-2
                  hover:bg-surface-2 btn-press
                  disabled:opacity-50
                "
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="
                  flex-1 inline-flex items-center justify-center gap-2
                  rounded-lg bg-accent px-4 py-2.5
                  text-sm font-semibold text-on-accent shadow-sm
                  hover:bg-accent-hover btn-press
                  disabled:opacity-50
                "
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Add UPI Link
              </button>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default UPIFormModal;

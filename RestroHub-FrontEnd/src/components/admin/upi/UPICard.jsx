import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  CreditCard,
  Check,
  Copy,
  Trash2,
  TestTube,
  Star,
  Loader2,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

const UPICard = ({ link, onCopy, onSetDefault, onDelete, onTest, copiedId }) => {
  const [deleting, setDeleting] = useState(false);
  const [settingDefault, setSettingDefault] = useState(false);

  // ------------------------------------
  // HANDLERS
  // ------------------------------------
  const handleSetDefault = async () => {
    try {
      setSettingDefault(true);
      await onSetDefault(link.id);
    } catch (err) {
      console.error('Failed to set default:', err);
      toast.error('Failed to set default UPI link');
    } finally {
      setSettingDefault(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${link.name}" (${link.upiId}) UPI link?`)) return;
    try {
      setDeleting(true);
      await onDelete(link.id);
    } catch (err) {
      console.error('Failed to delete:', err);
      toast.error('Failed to delete UPI link');
    } finally {
      setDeleting(false);
    }
  };

  const isCopied = copiedId === link.id;

  return (
    <div
      className={`
        overflow-hidden rounded-2xl border bg-raised
        transition-colors duration-150
        ${
          link.isDefault
            ? 'border-accent-line hover:border-accent'
            : 'border-line hover:border-line-strong'
        }
      `}
    >
      {/* ============================= */}
      {/* HEADER                        */}
      {/* ============================= */}
      <div className="border-b border-line px-4 py-4 sm:px-6 sm:py-5">
        {/* Default Badge */}
        {link.isDefault && (
          <div className="mb-3 flex items-center gap-2">
            <Star className="h-3.5 w-3.5 text-accent-ink fill-current" />
            <span
              className="
                inline-flex items-center rounded-full
                bg-accent-soft px-2.5 py-0.5
                text-xs font-medium text-accent-ink
              "
            >
              Default Payment
            </span>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          {/* Left: Icon + Details */}
          <div className="flex items-center gap-3">
            <div
              className={`
                flex h-10 w-10 shrink-0 items-center justify-center rounded-xl
                sm:h-12 sm:w-12
                ${link.isDefault ? 'bg-accent-soft' : 'bg-surface'}
              `}
            >
              <CreditCard
                className={`
                  h-5 w-5 sm:h-6 sm:w-6
                  ${link.isDefault ? 'text-accent-ink' : 'text-fg-3'}
                `}
              />
            </div>
            <div className="min-w-0">
              <h4 className="truncate text-sm font-semibold text-fg sm:text-base">{link.name}</h4>
              <p className="truncate text-sm text-fg-3">{link.upiId}</p>
            </div>
          </div>

          {/* Right: Copy Button */}
          <button
            onClick={() => onCopy(link.upiId, link.id)}
            className={`
              inline-flex h-9 w-9 shrink-0 items-center justify-center
              rounded-lg btn-press
              ${isCopied ? 'bg-ok-bg text-ok' : 'bg-surface text-fg-3 hover:bg-surface-2'}
            `}
            title={isCopied ? 'Copied!' : 'Copy UPI ID'}
          >
            {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ============================= */}
      {/* BODY - Stats                  */}
      {/* ============================= */}
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {/* Transactions */}
          <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-fg-3 sm:text-sm">Transactions</p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-ok">
                <ArrowUpRight className="h-3 w-3" />
                12%
              </span>
            </div>
            <p className="mt-1 text-lg font-bold text-fg sm:text-xl">{link.transactions}</p>
          </div>

          {/* Revenue */}
          <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-fg-3 sm:text-sm">Revenue</p>
              <span className="inline-flex items-center gap-0.5 text-xs font-medium text-ok">
                <ArrowUpRight className="h-3 w-3" />
                8%
              </span>
            </div>
            <p className="mt-1 text-lg font-bold text-fg sm:text-xl">
              ₹{link.revenue.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* ============================= */}
      {/* FOOTER - Actions              */}
      {/* ============================= */}
      <div className="border-t border-line px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2">
          {/* Test Button */}
          <button
            onClick={() => onTest(link)}
            className="
              inline-flex flex-1 items-center justify-center gap-2
              rounded-lg bg-accent-soft px-3 py-2.5
              text-xs font-medium text-accent-ink sm:text-sm
              hover:bg-accent-line/40 btn-press
            "
          >
            <TestTube className="h-4 w-4" />
            Test ₹1
          </button>

          {/* Set Default */}
          {!link.isDefault && (
            <button
              onClick={handleSetDefault}
              disabled={settingDefault}
              className="
                inline-flex flex-1 items-center justify-center gap-2
                rounded-lg bg-ok-bg px-3 py-2.5
                text-xs font-medium text-ok sm:text-sm
                hover:bg-ok/15 btn-press
                disabled:opacity-50
              "
            >
              {settingDefault ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Star className="h-4 w-4" />
              )}
              Set Default
            </button>
          )}

          {/* Delete */}
          {!link.isDefault && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="
                inline-flex h-10 w-10 shrink-0 items-center justify-center
                rounded-lg bg-danger-bg text-danger
                hover:bg-danger-line/40 btn-press
                disabled:opacity-50
              "
              title="Delete"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default UPICard;

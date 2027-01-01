import { Plus, CreditCard } from 'lucide-react';

const UPIHeader = ({ onAddLink, totalLinks = 0 }) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Left */}
      <div>
        <div className="flex items-center gap-2">
          <CreditCard className="hidden h-6 w-6 text-accent-ink sm:block" />
          <h2 className="text-xl font-bold text-fg sm:text-2xl">UPI Links</h2>
          {totalLinks > 0 && (
            <span
              className="
                rounded-full bg-accent-soft px-2.5 py-0.5
                text-xs font-semibold text-accent-ink
              "
            >
              {totalLinks}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-3">Manage your payment UPI IDs</p>
      </div>

      {/* Right */}
      <button
        onClick={onAddLink}
        className="
          inline-flex w-full items-center justify-center gap-2
          rounded-lg bg-accent-soft px-5 py-2.5
          text-sm font-medium text-accent-ink
          border border-accent-line
          hover:bg-accent-line/40 btn-press
          sm:w-auto
        "
      >
        <Plus className="h-4 w-4" />
        Add UPI Link
      </button>
    </div>
  );
};

export default UPIHeader;

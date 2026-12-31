import { Plus, Building2 } from 'lucide-react';

const BranchHeader = ({ onAddBranch, totalBranches = 0 }) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Left */}
      <div>
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-accent-ink hidden sm:block" />
          <h2 className="text-xl font-bold text-fg sm:text-2xl">Branches</h2>
          {totalBranches > 0 && (
            <span
              className="rounded-full bg-accent-soft px-2.5 py-0.5
                             text-xs font-bold text-accent-ink"
            >
              {totalBranches}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-3">Manage your restaurant locations and addresses</p>
      </div>

      {/* Right */}
      <button
        onClick={onAddBranch}
        className="inline-flex items-center justify-center gap-2
                   rounded-xl bg-accent
                   px-5 py-2.5 text-sm font-semibold text-on-accent
                   shadow-sm
                   hover:bg-accent-hover
                   btn-press w-full sm:w-auto"
      >
        <Plus className="h-4 w-4" />
        Add Branch
      </button>
    </div>
  );
};

export default BranchHeader;

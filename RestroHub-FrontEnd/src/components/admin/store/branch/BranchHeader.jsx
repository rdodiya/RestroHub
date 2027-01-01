import { Plus, Building2 } from 'lucide-react';

const BranchHeader = ({ onAddBranch, totalBranches = 0 }) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Left */}
      <div>
        <div className="flex items-center gap-2.5">
          <Building2 className="hidden h-5 w-5 text-accent-ink sm:block" strokeWidth={1.75} />
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">Branches</h1>
          {totalBranches > 0 && (
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-accent-ink">
              {totalBranches}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-3">Manage restaurant locations and addresses</p>
      </div>

      {/* Right */}
      <button
        onClick={onAddBranch}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-rail-fg shadow-card btn-press hover:bg-rail-2 sm:w-auto"
      >
        <Plus className="h-4 w-4 text-turq" strokeWidth={1.75} />
        Add branch
      </button>
    </div>
  );
};

export default BranchHeader;

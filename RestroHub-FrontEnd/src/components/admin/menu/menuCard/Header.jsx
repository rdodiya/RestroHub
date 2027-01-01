// MenuHeader.jsx
import { Plus, UtensilsCrossed } from 'lucide-react';

const MenuHeader = ({ activeTab, onAddItem, onCreateMenu }) => {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
          Menu management
        </h1>
        <p className="mt-1 text-sm text-fg-3">Manage food items, categories, and menus</p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {activeTab === 'menus' ? (
          <button
            onClick={onCreateMenu}
            className="flex items-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-rail-fg shadow-card btn-press hover:bg-rail-2"
          >
            <UtensilsCrossed className="h-4 w-4 text-turq" strokeWidth={1.75} />
            Create menu
          </button>
        ) : (
          <>
            <button
              onClick={onCreateMenu}
              className="flex items-center gap-2 rounded-full border border-line bg-raised px-4 py-2.5 text-sm font-medium text-fg shadow-card btn-press hover:border-line-strong hover:bg-surface-2"
            >
              <UtensilsCrossed className="h-4 w-4 text-accent-ink" strokeWidth={1.75} />
              Create menu
            </button>
            <button
              onClick={onAddItem}
              className="flex items-center gap-2 rounded-full bg-rail px-5 py-2.5 text-sm font-medium text-rail-fg shadow-card btn-press hover:bg-rail-2"
            >
              <Plus className="h-4 w-4 text-turq" strokeWidth={1.75} />
              Add item
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default MenuHeader;

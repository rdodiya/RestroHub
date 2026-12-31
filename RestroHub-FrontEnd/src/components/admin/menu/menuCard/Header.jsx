// MenuHeader.jsx
import { Plus, UtensilsCrossed } from 'lucide-react';

const MenuHeader = ({ activeTab, onAddItem, onCreateMenu }) => {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-fg">Menu Management</h1>
        <p className="text-sm text-fg-3 mt-1">Manage your food items and menus</p>
      </div>

      <div className="flex gap-3">
        {activeTab === 'menus' ? (
          <button
            onClick={onCreateMenu}
            className="flex items-center gap-2 px-5 py-2.5 bg-accent text-on-accent
                       rounded-xl hover:bg-accent-hover btn-press font-medium shadow-sm"
          >
            <UtensilsCrossed className="w-4 h-4" />
            Create Menu
          </button>
        ) : (
          <>
            <button
              onClick={onCreateMenu}
              className="flex items-center gap-2 px-4 py-2.5 border border-accent
                         text-accent-ink rounded-xl hover:bg-accent-soft btn-press
                         font-medium"
            >
              <UtensilsCrossed className="w-4 h-4" />
              Create Menu
            </button>
            <button
              onClick={onAddItem}
              className="flex items-center gap-2 px-5 py-2.5 bg-accent text-on-accent
                         rounded-xl hover:bg-accent-hover btn-press font-medium shadow-sm"
            >
              <Plus className="w-5 h-5" />
              Add Item
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default MenuHeader;

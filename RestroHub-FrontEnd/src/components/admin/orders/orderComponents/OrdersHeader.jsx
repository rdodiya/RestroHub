import { Search } from 'lucide-react';

const OrdersHeader = ({ searchQuery, onSearchChange }) => {
  return (
    <div className="space-y-4">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-fg">Orders</h1>
        <p className="text-fg-3">Manage and track all your orders</p>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2 bg-raised rounded-xl px-4 py-2.5 border border-line shadow-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-colors">
        <Search className="w-5 h-5 text-fg-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search orders, tables, items"
          className="bg-transparent outline-none flex-1 text-sm text-fg placeholder:text-fg-3"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="text-fg-3 hover:text-fg-2 text-sm font-medium"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
};

export default OrdersHeader;

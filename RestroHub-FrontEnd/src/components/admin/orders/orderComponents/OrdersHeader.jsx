import { Search } from 'lucide-react';

const OrdersHeader = ({ searchQuery, onSearchChange }) => {
  return (
    <div className="space-y-4">
      {/* Title */}
      <div>
        <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">Orders</h1>
        <p className="mt-1 text-sm text-fg-3">Manage and track all orders across tables</p>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2 rounded-full border border-line bg-raised px-4 py-2.5 shadow-card transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
        <Search className="h-4 w-4 text-fg-3" />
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

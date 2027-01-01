const OrderFilters = ({ filters, activeFilter, onFilterChange, orders }) => {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {filters.map((filter) => {
        const count =
          filter.id === 'all' ? orders.length : orders.filter((o) => o.status === filter.id).length;

        const isActive = activeFilter === filter.id;

        return (
          <button
            key={filter.id}
            onClick={() => onFilterChange(filter.id)}
            className={`flex shrink-0 items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap btn-press ${
              isActive
                ? 'bg-accent-soft border border-accent-line text-accent-ink'
                : 'bg-raised text-fg-2 hover:bg-surface-2 border border-line'
            }`}
          >
            <span className={isActive ? 'text-accent-ink' : 'text-fg-2'}>{filter.label}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                isActive ? 'bg-raised text-accent-ink' : 'bg-surface-2 text-fg-2'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default OrderFilters;

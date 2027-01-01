const TablesStatusLegend = ({ tables = [] }) => {
  const activeTables = tables.filter((table) => table.isActive !== false);
  const counts = {
    available: activeTables.filter((t) => t.status === 'available').length,
    occupied: activeTables.filter((t) => t.status === 'occupied').length,
    reserved: activeTables.filter((t) => t.status === 'reserved').length,
  };

  const statuses = [
    { key: 'available', label: 'Available', dotColor: 'bg-ok', count: counts.available },
    { key: 'occupied', label: 'Occupied', dotColor: 'bg-danger', count: counts.occupied },
    { key: 'reserved', label: 'Reserved', dotColor: 'bg-warn', count: counts.reserved },
  ];

  return (
    <div
      className="
        flex flex-wrap items-center gap-3 rounded-xl
        border border-line bg-raised px-4 py-3
        sm:gap-5 sm:px-5
      "
    >
      <span className="text-sm font-medium text-fg-3">Status:</span>
      {statuses.map((s) => (
        <div key={s.key} className="flex items-center gap-1.5">
          <span className={`inline-block h-2.5 w-2.5 rounded-full ${s.dotColor}`} />
          <span className="text-sm text-fg-2">{s.label}</span>
          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-fg-2">
            {s.count}
          </span>
        </div>
      ))}
    </div>
  );
};

export default TablesStatusLegend;

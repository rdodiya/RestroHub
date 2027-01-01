import { useState, useEffect } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import api from '@services/common/api';
import { useBranch } from '@context/BranchContext';

const DOT_COLORS = ['bg-turq', 'bg-accent', 'bg-accent/45', 'bg-fg-3/50'];
const BAR_COLORS = ['bg-turq', 'bg-accent', 'bg-accent/40', 'bg-surface-2'];

// GET /secure/api/v1/dashboard/top-items?branchId -> [{ name, quantity }]
const TopItems = () => {
  const { effectiveBranchId } = useBranch();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!effectiveBranchId) return;
    setLoaded(false);
    api
      .get('/secure/api/v1/dashboard/top-items', { params: { branchId: effectiveBranchId } })
      .then((r) => setItems(Array.isArray(r.data) ? r.data : []))
      .catch(() => setItems([]))
      .finally(() => setLoaded(true));
  }, [effectiveBranchId]);

  const topList = items.slice(0, 5);
  const totalQty = topList.reduce((sum, item) => sum + Number(item.quantity ?? item.count ?? 0), 0);

  return (
    <div className="bento-card flex h-full flex-col p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-fg">Top items</h2>
        <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-fg-3">
          By orders
        </span>
      </div>

      {!loaded ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-9 rounded-xl bg-surface-2" />
          ))}
        </div>
      ) : topList.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center text-fg-3">
          <UtensilsCrossed className="mb-2 h-7 w-7 opacity-40" />
          <p className="text-sm">No top items recorded yet</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-4">
          {/* Proportional stacked bar echoing the reference Top Contacts graphic */}
          <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-surface-2">
            {topList.map((item, i) => {
              const qty = Number(item.quantity ?? item.count ?? 0);
              const pct = totalQty > 0 ? Math.max(6, (qty / totalQty) * 100) : 20;
              return (
                <div
                  key={item.name ?? item.foodName ?? i}
                  className={`h-full rounded-full ${BAR_COLORS[i] || 'bg-surface-2'}`}
                  style={{ width: `${pct}%` }}
                  title={`${item.name ?? item.foodName}: ${qty}`}
                />
              );
            })}
          </div>

          <ul className="space-y-3">
            {topList.map((item, i) => {
              const qty = Number(item.quantity ?? item.count ?? 0);
              const pct = totalQty > 0 ? Math.round((qty / totalQty) * 100) : 0;
              return (
                <li
                  key={item.name ?? item.foodName ?? i}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT_COLORS[i] || 'bg-line-strong'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-fg">
                      {item.name ?? item.foodName}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 tabular-nums">
                    <span className="text-xs text-fg-3">{pct}%</span>
                    <span className="w-8 text-right font-semibold text-fg">{qty}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default TopItems;

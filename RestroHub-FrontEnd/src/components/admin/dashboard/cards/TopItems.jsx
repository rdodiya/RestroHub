import { useState, useEffect } from 'react';
import api from '@services/common/api';
import { useBranch } from '@context/BranchContext';

// GET /secure/api/v1/dashboard/top-items?branchId -> [{ name, quantity }]
const TopItems = () => {
  const { effectiveBranchId } = useBranch();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!effectiveBranchId) return;
    api
      .get('/secure/api/v1/dashboard/top-items', { params: { branchId: effectiveBranchId } })
      .then((r) => setItems(Array.isArray(r.data) ? r.data : []))
      .catch(() => setItems([]));
  }, [effectiveBranchId]);

  if (items.length === 0) return null;

  return (
    <div className="rounded-2xl p-6 shadow-sm border bg-raised border-line">
      <h2 className="text-lg font-semibold mb-4 text-fg">Top Items</h2>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={item.name ?? i} className="flex justify-between text-sm text-fg-2">
            <span className="truncate">{item.name ?? item.foodName}</span>
            <span className="font-semibold">{item.quantity ?? item.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TopItems;

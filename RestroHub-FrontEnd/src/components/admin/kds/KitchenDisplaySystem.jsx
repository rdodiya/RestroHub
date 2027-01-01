import React, { useState, useEffect } from 'react';
import api from '@services/common/api';
import KanbanBoard from './KanbanBoard';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';
import useOrderStream from '@hooks/useOrderStream';

const KitchenDisplaySystem = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { effectiveBranchId: branchId } = useBranch();

  const fetchActiveOrders = async (silent = false) => {
    if (!branchId) return;
    try {
      if (!silent) setLoading(true);
      const response = await api.get(`/secure/api/v1/orders/branch/${branchId}/active`);
      setOrders(response.data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load active orders');
    } finally {
      setLoading(false);
    }
  };

  const { connected: isConnected } = useOrderStream(() => fetchActiveOrders(true));

  useEffect(() => {
    fetchActiveOrders();
  }, [branchId]);

  const handleStatusUpdate = (orderId, newStatus) => {
    setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, status: newStatus } : o)));
  };

  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col gap-4">
      <div className="bento-card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
        <div>
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[26px]">
            Kitchen display
          </h1>
          <div className="mt-1 flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${isConnected ? 'bg-turq' : 'bg-danger'}`}
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-fg-3">
              {isConnected ? 'Live sync active' : 'Polling every 15s'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchActiveOrders()}
            className="rounded-full bg-rail px-4 py-2 text-xs font-medium text-rail-fg btn-press hover:bg-rail-2"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          </div>
        ) : (
          <KanbanBoard orders={orders} onStatusUpdate={handleStatusUpdate} />
        )}
      </div>
    </div>
  );
};

export default KitchenDisplaySystem;

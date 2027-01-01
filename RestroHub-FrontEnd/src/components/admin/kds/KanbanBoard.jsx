import React from 'react';
import OrderCard from './OrderCard';

const KanbanBoard = ({ orders, onStatusUpdate }) => {
  const pendingOrders = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED');
  const preparingOrders = orders.filter((o) => o.status === 'PREPARING');
  const readyOrders = orders.filter((o) => o.status === 'READY');

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full overflow-hidden">
      <div className="flex flex-col h-full bg-raised rounded-[20px] p-4 border border-line shadow-card">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-line">
          <h2 className="text-base font-semibold text-st-pending">Pending</h2>
          <span className="bg-st-pending-bg text-st-pending py-0.5 px-2.5 rounded-full font-semibold text-xs tabular-nums">
            {pendingOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {pendingOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {pendingOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-sm text-fg-3 font-medium">
              No pending orders
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col h-full bg-raised rounded-[20px] p-4 border border-line shadow-card">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-line">
          <h2 className="text-base font-semibold text-st-preparing">Preparing</h2>
          <span className="bg-st-preparing-bg text-st-preparing py-0.5 px-2.5 rounded-full font-semibold text-xs tabular-nums">
            {preparingOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {preparingOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {preparingOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-sm text-fg-3 font-medium">
              No orders preparing
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col h-full bg-raised rounded-[20px] p-4 border border-line shadow-card">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-line">
          <h2 className="text-base font-semibold text-st-ready">Ready</h2>
          <span className="bg-st-ready-bg text-st-ready py-0.5 px-2.5 rounded-full font-semibold text-xs tabular-nums">
            {readyOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {readyOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {readyOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-sm text-fg-3 font-medium">
              No orders ready
            </div>
          )}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgb(var(--ui-line-strong));
          border-radius: 20px;
        }
      `}</style>
    </div>
  );
};

export default KanbanBoard;

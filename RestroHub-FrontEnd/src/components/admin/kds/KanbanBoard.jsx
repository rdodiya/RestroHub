import React from 'react';
import OrderCard from './OrderCard';

const KanbanBoard = ({ orders, onStatusUpdate }) => {
  const pendingOrders = orders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED');
  const preparingOrders = orders.filter((o) => o.status === 'PREPARING');
  const readyOrders = orders.filter((o) => o.status === 'READY');

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full overflow-hidden">
      <div className="flex flex-col h-full bg-surface rounded-xl p-4 border border-line">
        <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-st-pending/30">
          <h2 className="text-xl font-black text-st-pending uppercase tracking-wider">Pending</h2>
          <span className="bg-st-pending-bg text-st-pending py-1 px-3 rounded-full font-bold text-sm">
            {pendingOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {pendingOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {pendingOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-fg-3 font-medium">
              No pending orders
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col h-full bg-st-preparing-bg/50 rounded-xl p-4 border border-st-preparing/20">
        <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-st-preparing/30">
          <h2 className="text-xl font-black text-st-preparing uppercase tracking-wider">
            Preparing
          </h2>
          <span className="bg-st-preparing-bg text-st-preparing py-1 px-3 rounded-full font-bold text-sm">
            {preparingOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {preparingOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {preparingOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-st-preparing/60 font-medium">
              No orders preparing
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col h-full bg-st-ready-bg/50 rounded-xl p-4 border border-st-ready/20">
        <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-st-ready/30">
          <h2 className="text-xl font-black text-st-ready uppercase tracking-wider">Ready</h2>
          <span className="bg-st-ready-bg text-st-ready py-1 px-3 rounded-full font-bold text-sm">
            {readyOrders.length}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 pb-20 custom-scrollbar">
          {readyOrders.map((order) => (
            <OrderCard key={order.orderId} order={order} onStatusUpdate={onStatusUpdate} />
          ))}
          {readyOrders.length === 0 && (
            <div className="h-32 flex items-center justify-center text-st-ready/60 font-medium">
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

import React, { useState, useEffect } from 'react';
import { Clock, ChefHat, CheckCircle, AlertCircle } from 'lucide-react';
import api from '@services/common/api';
import toast from 'react-hot-toast';

const OrderCard = ({ order, onStatusUpdate }) => {
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const calculateElapsed = () => {
      const createdTime = new Date(order.createdAt).getTime();
      const now = new Date().getTime();
      setElapsedMinutes(Math.floor((now - createdTime) / 60000));
    };

    calculateElapsed();
    const interval = setInterval(calculateElapsed, 60000);
    return () => clearInterval(interval);
  }, [order.createdAt]);

  const handleUpdateStatus = async (newStatus) => {
    setIsUpdating(true);
    try {
      await api.patch(`/secure/api/v1/orders/${order.orderId}/status`, { status: newStatus });
      onStatusUpdate(order.orderId, newStatus);
    } catch (error) {
      console.error('Failed to update order status', error);
      toast.error('Failed to update order status');
    } finally {
      setIsUpdating(false);
    }
  };

  const isUrgent = elapsedMinutes >= 20 && order.status !== 'READY';
  const isWarning = elapsedMinutes >= 15 && elapsedMinutes < 20 && order.status !== 'READY';

  let borderColor = 'border-line';
  let bgColor = 'bg-raised';
  if (isUrgent) {
    borderColor = 'border-danger animate-pulse';
    bgColor = 'bg-danger-bg';
  } else if (isWarning) {
    borderColor = 'border-warn';
    bgColor = 'bg-warn-bg';
  }

  return (
    <div
      className={`p-4 rounded-xl border-2 shadow-sm mb-4 transition-colors duration-150 ease-ui ${borderColor} ${bgColor}`}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-xl font-bold text-fg">Table {order.tableNumber || 'N/A'}</h3>
          <p className="text-sm text-fg-3 font-medium">#{order.orderId}</p>
        </div>
        <div
          className={`flex items-center space-x-1 px-2 py-1 rounded-full text-sm font-bold ${isUrgent ? 'bg-danger-bg text-danger' : isWarning ? 'bg-warn-bg text-warn' : 'bg-surface-2 text-fg-2'}`}
        >
          {isUrgent ? <AlertCircle size={16} /> : <Clock size={16} />}
          <span>{elapsedMinutes}m</span>
        </div>
      </div>

      <div className="space-y-2 mb-4 min-h-[100px]">
        {order.items?.map((item) => (
          <div
            key={item.id}
            className="flex justify-between text-fg-2 border-b border-line pb-2 last:border-0"
          >
            <div>
              <span className="font-bold mr-2">{item.quantity}x</span>
              <span className="text-lg">{item.foodName}</span>
              {item.specialRequest && (
                <p className="text-sm text-danger italic ml-6">Note: {item.specialRequest}</p>
              )}
            </div>
          </div>
        ))}
        {order.specialInstructions && (
          <div className="mt-2 p-2 bg-warn-bg rounded text-sm text-warn font-medium border border-warn/30">
            Order Note: {order.specialInstructions}
          </div>
        )}
      </div>

      <div className="flex space-x-2 mt-auto">
        {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
          <button
            disabled={isUpdating}
            onClick={() => handleUpdateStatus('PREPARING')}
            className="flex-1 flex items-center justify-center space-x-2 bg-accent hover:bg-accent-hover text-on-accent py-3 rounded-lg font-bold btn-press disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChefHat size={20} />
            <span>Start Cooking</span>
          </button>
        )}
        {order.status === 'PREPARING' && (
          <button
            disabled={isUpdating}
            onClick={() => handleUpdateStatus('READY')}
            className="flex-1 flex items-center justify-center space-x-2 bg-ok hover:opacity-90 text-canvas py-3 rounded-lg font-bold btn-press disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle size={20} />
            <span>Mark Ready</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default OrderCard;

import { useState } from 'react';
import {
  Clock,
  UserCheck,
  ChefHat,
  CheckCircle2,
  UtensilsCrossed,
  Receipt,
  CreditCard,
  XCircle,
  Phone,
  MoreVertical,
  Loader2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@services/common/api';

// Format ISO createdAt into a human-readable time
const formatTime = (iso) => {
  if (!iso) return '';

  try {
    const date = new Date(iso);

    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
};

// Format amount in Indian Rupees
const formatAmount = (value) => {
  const num = Number(value);

  if (Number.isNaN(num)) {
    return '₹0';
  }

  return `₹${num.toLocaleString('en-IN')}`;
};

// ------------------------------------
// STATUS CONFIG
// ------------------------------------

const statusConfig = {
  PENDING: {
    bg: 'bg-st-pending-bg',
    text: 'text-st-pending',
    border: 'border-st-pending/30',
    icon: Clock,
    label: 'Pending',
  },

  CONFIRMED: {
    bg: 'bg-st-confirmed-bg',
    text: 'text-st-confirmed',
    border: 'border-st-confirmed/30',
    icon: UserCheck,
    label: 'Confirmed',
  },

  PREPARING: {
    bg: 'bg-st-preparing-bg',
    text: 'text-st-preparing',
    border: 'border-st-preparing/30',
    icon: ChefHat,
    label: 'Preparing',
  },

  READY: {
    bg: 'bg-st-ready-bg',
    text: 'text-st-ready',
    border: 'border-st-ready/30',
    icon: CheckCircle2,
    label: 'Ready',
  },

  SERVED: {
    bg: 'bg-st-served-bg',
    text: 'text-st-served',
    border: 'border-st-served/30',
    icon: UtensilsCrossed,
    label: 'Served',
  },

  BILLED: {
    bg: 'bg-st-billed-bg',
    text: 'text-st-billed',
    border: 'border-st-billed/30',
    icon: Receipt,
    label: 'Billed',
  },

  COMPLETED: {
    bg: 'bg-st-completed-bg',
    text: 'text-st-completed',
    border: 'border-st-completed/30',
    icon: CreditCard,
    label: 'Completed',
  },

  CANCELLED: {
    bg: 'bg-st-cancelled-bg',
    text: 'text-st-cancelled',
    border: 'border-st-cancelled/30',
    icon: XCircle,
    label: 'Cancelled',
  },
};

// ------------------------------------
// NEXT ACTION CONFIG
// ------------------------------------

const actionConfig = {
  PENDING: {
    label: 'Start Preparing',
    next: 'PREPARING',
    icon: ChefHat,
    bg: 'bg-accent-soft',
    text: 'text-accent-ink',
    hoverBg: 'hover:border-accent',
    border: 'border border-accent-line',
  },

  CONFIRMED: {
    label: 'Start Preparing',
    next: 'PREPARING',
    icon: ChefHat,
    bg: 'bg-accent-soft',
    text: 'text-accent-ink',
    hoverBg: 'hover:border-accent',
    border: 'border border-accent-line',
  },

  PREPARING: {
    label: 'Mark Ready',
    next: 'READY',
    icon: CheckCircle2,
    bg: 'bg-ok-bg',
    text: 'text-ok',
    hoverBg: 'hover:border-ok',
    border: 'border border-ok/30',
  },

  READY: {
    label: 'Generate Bill',
    next: 'BILLED',
    icon: Receipt,
    bg: 'bg-st-billed-bg',
    text: 'text-st-billed',
    hoverBg: 'hover:border-st-billed',
    border: 'border border-st-billed/30',
  },

  BILLED: {
    label: 'Complete Order',
    next: 'COMPLETED',
    icon: CreditCard,
    bg: 'bg-surface',
    text: 'text-fg-2',
    hoverBg: 'hover:bg-surface-2 hover:border-line-strong',
    border: 'border border-line',
  },
};

// ------------------------------------
// ORDER CARD
// ------------------------------------

const OrderCard = ({ order, onStatusUpdate, compact = false }) => {
  const [updating, setUpdating] = useState(false);

  const currentStatus = order?.status?.toUpperCase() || 'PENDING';

  const status = statusConfig[currentStatus] || {
    bg: 'bg-surface',
    text: 'text-fg-2',
    border: 'border-line',
    icon: Clock,
    label: order?.status || 'Unknown',
  };

  const action = actionConfig[currentStatus];

  const StatusIcon = status.icon;

  // ------------------------------------
  // UPDATE ORDER STATUS
  // ------------------------------------

  const handleAction = async () => {
    if (!action || !order?.orderId) {
      return;
    }

    try {
      setUpdating(true);

      const backendStatus = action.next.toUpperCase();

      await api.patch(`/secure/api/v1/orders/${order.orderId}/status`, {
        status: backendStatus,
      });

      if (onStatusUpdate) {
        onStatusUpdate(order.orderId, backendStatus);
      }
    } catch (err) {
      console.error('Failed to update order status:', err.response?.data || err);

      toast.error(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = async () => {
    if (!order?.orderId) return;
    const isConfirmed = window.confirm(`Are you sure you want to cancel Order #${order.orderId}?`);
    if (!isConfirmed) return;

    try {
      setUpdating(true);
      await api.post(`/secure/api/v1/orders/${order.orderId}/cancel`);
      toast.success(`Order #${order.orderId} cancelled`);
      if (onStatusUpdate) {
        onStatusUpdate(order.orderId, 'CANCELLED');
      }
    } catch (err) {
      console.error('Failed to cancel order:', err);
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setUpdating(false);
    }
  };

  // ------------------------------------
  // RENDER
  // ------------------------------------

  return (
    <div
      className={`bg-raised rounded-2xl shadow-sm border border-line hover:border-line-strong transition-colors ${compact ? 'p-3.5' : 'p-5'}`}
    >
      {/* Header */}
      <div className={`flex items-start justify-between ${compact ? 'mb-2.5' : 'mb-4'}`}>
        <div className="flex items-center gap-2.5">
          {/* Order ID */}
          <div
            className={`${compact ? 'w-9 h-9 text-xs' : 'w-12 h-12 text-sm'} bg-accent-soft rounded-xl flex items-center justify-center border border-accent-line shrink-0`}
          >
            <span className="font-bold text-accent-ink">#{order?.orderId}</span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Table */}
              <span className={`font-semibold text-fg ${compact ? 'text-sm' : ''}`}>
                Table {order?.tableNumber || order?.table || '—'}
              </span>

              {/* Status */}
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.text} border ${status.border}`}
              >
                <StatusIcon className="w-3 h-3" />
                {status.label}
              </span>
            </div>

            <p className="text-xs text-fg-3 mt-0.5">{formatTime(order?.createdAt)}</p>
          </div>
        </div>

        {/* More Button */}
        <button
          type="button"
          className="p-1.5 hover:bg-surface-2 rounded-lg transition-colors text-fg-3 hover:text-fg-2"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Customer Information */}
      <div
        className={`flex items-center gap-2.5 bg-surface rounded-xl border border-line ${compact ? 'p-2 mb-2.5' : 'p-3 mb-4'}`}
      >
        <div
          className={`${compact ? 'w-7 h-7 text-xs' : 'w-8 h-8 text-sm'} bg-accent-soft rounded-full flex items-center justify-center border border-accent-line shrink-0`}
        >
          <span className="font-semibold text-accent-ink">
            {(order?.customerName || 'C').charAt(0).toUpperCase()}
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-fg truncate">
            {order?.customerName || 'Walk-in'}
          </p>

          <div className="flex items-center gap-1 text-[11px] text-fg-3 truncate">
            <Phone className="w-3 h-3 shrink-0" />

            <span className="truncate">{order?.customerPhone || '—'}</span>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className={`space-y-1.5 ${compact ? 'mb-3' : 'mb-4'}`}>
        <div className={compact ? 'max-h-24 overflow-y-auto space-y-1 pr-1' : 'space-y-2'}>
          {(order?.items || []).map((item, index) => (
            <div key={item?.foodId || index} className="flex justify-between items-center text-xs">
              <span className="text-fg-2 truncate pr-2">
                <span className="font-medium text-fg">{item?.quantity || 0}x</span>{' '}
                {item?.foodName || 'Unknown Item'}
              </span>

              <span className="text-fg font-medium whitespace-nowrap">
                {formatAmount(item?.subtotal)}
              </span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="flex justify-between items-center pt-2 border-t border-line">
          <span className="font-semibold text-fg-2 text-xs">Total</span>

          <span className={`font-bold text-fg ${compact ? 'text-base' : 'text-lg'}`}>
            {formatAmount(order?.totalAmount ?? order?.amount)}
          </span>
        </div>
      </div>

      {/* Action Button */}
      {action && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAction}
            disabled={updating}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl transition-colors font-semibold disabled:opacity-50 ${compact ? 'px-2.5 py-2 text-xs' : 'px-4 py-2.5 text-sm'} ${action.bg} ${action.text} ${action.hoverBg} ${action.border}`}
          >
            {updating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <action.icon className="w-3.5 h-3.5" />
            )}

            {updating ? 'Updating...' : action.label}
          </button>
          {currentStatus === 'PENDING' && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={updating}
              className={`flex items-center justify-center gap-1 rounded-xl transition-colors font-semibold text-danger bg-danger-bg hover:bg-danger-bg border border-danger-line disabled:opacity-50 ${compact ? 'px-2 py-2 text-xs' : 'px-3 py-2.5 text-sm'}`}
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderCard;

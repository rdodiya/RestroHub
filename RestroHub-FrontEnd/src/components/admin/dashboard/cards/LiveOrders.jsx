import { useState, useEffect } from 'react';
import {
  Clock,
  ChefHat,
  CheckCircle2,
  Receipt,
  XCircle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import OrderCard from '../../orders/orderComponents/OrderCard';
import toast from 'react-hot-toast';

// Format ISO createdAt into readable time ago string
const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const now = new Date().getTime() / 1000;
  const created = new Date(iso).getTime() / 1000;
  const diff = now - created;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

// Status badge config matching backend OrderStatus enum
const StatusBadge = ({ status }) => {
  const config = {
    PENDING: { bg: 'bg-st-pending-bg', text: 'text-st-pending', icon: Clock, label: 'Pending' },
    CONFIRMED: {
      bg: 'bg-st-confirmed-bg',
      text: 'text-st-confirmed',
      icon: CheckCircle2,
      label: 'Confirmed',
    },
    PREPARING: {
      bg: 'bg-st-preparing-bg',
      text: 'text-st-preparing',
      icon: ChefHat,
      label: 'Preparing',
    },
    READY: { bg: 'bg-st-ready-bg', text: 'text-st-ready', icon: CheckCircle2, label: 'Ready' },
    BILLED: { bg: 'bg-st-billed-bg', text: 'text-st-billed', icon: Receipt, label: 'Billed' },
    CANCELLED: {
      bg: 'bg-st-cancelled-bg',
      text: 'text-st-cancelled',
      icon: XCircle,
      label: 'Cancelled',
    },
  };

  const { bg, text, icon: Icon, label: lbl } = config[status] || config.PENDING;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${bg} ${text}`}
    >
      <Icon className="w-3 h-3" />
      {lbl}
    </span>
  );
};

const LiveOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);

    const handleOrdersUpdated = () => {
      fetchOrders();
    };
    window.addEventListener('restrohub:order-updated', handleOrdersUpdated);

    return () => {
      clearInterval(interval);
      window.removeEventListener('restrohub:order-updated', handleOrdersUpdated);
    };
  }, []);

  const fetchOrders = async () => {
    try {
      setRefreshing(true);
      setError(null);

      // Get branchId from authenticated user's restaurant context
      const branchRes = await api.get('/secure/api/v1/users/fetchRestaurantId');
      const branchData = branchRes.data || {};
      const branchId = branchData.branchId;

      if (!branchId) {
        setError('No branch found for current user');
        setOrders([]);
        return;
      }

      const response = await api.get(`/secure/api/v1/orders/branch/${branchId}/active`);
      const data = Array.isArray(response.data) ? response.data : [];

      // Transform backend OrderResponse to format expected by OrderCard
      const transformed = data.map((order) => ({
        orderId: order.orderId,
        tableNumber: order.tableNumber,
        totalAmount: order.totalAmount,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        createdAt: order.createdAt,
        status: order.status,
        items:
          order.items?.map((item) => ({
            foodName: item.foodName,
            quantity: item.quantity,
            subtotal: item.subtotal,
            specialRequest: item.specialRequest,
          })) || [],
      }));

      setOrders(transformed);
    } catch (err) {
      console.error('Failed to fetch live orders:', err);
      toast.error('Failed to fetch orders');
      setError('Failed to load orders');
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  return (
    <div className="bento-card p-5 sm:p-6">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-fg">Live orders</h2>
          {orders.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-accent-ink">
              {orders.length} active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchOrders}
            disabled={refreshing}
            aria-label="Refresh live orders"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-raised text-fg-3 btn-press hover:border-line-strong hover:text-fg"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-accent' : ''}`} />
          </button>
          <a
            href="/admin/orders"
            className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-accent-ink btn-press hover:bg-accent-soft"
          >
            View all
          </a>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-4">
        {loading ? (
          [1, 2, 3, 4].map((i) => <AdminSkeleton key={i} variant="order" />)
        ) : error && orders.length === 0 ? (
          // Error State
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-danger/50 mx-auto mb-3" />
            <p className="text-danger mb-2">{error}</p>
            <button
              onClick={fetchOrders}
              className="text-sm text-danger underline underline-offset-2 hover:no-underline"
            >
              Try Again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle2 className="w-12 h-12 text-ok/50 mx-auto mb-3" />
            <p className="text-fg-3">No active orders right now</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {orders.map((order) => (
              <OrderCard key={order.orderId} order={order} compact={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveOrders;

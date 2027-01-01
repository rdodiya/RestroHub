import { useState, useEffect } from 'react';
import {
  IndianRupee,
  ShoppingCart,
  Clock,
  Armchair,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';

// ============================================
// STAT CARD (Private to this file)
// ============================================
const StatCard = ({ title, value, change, positive, subtitle, icon: Icon, pulse, progress }) => {
  // One accent tile for every card; colour carries meaning only (change arrows, pending dot).
  const colorClasses = 'bg-accent-soft text-accent';

  return (
    <div className="rounded-2xl p-4 sm:p-6 shadow-sm border bg-raised border-line">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div
          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center ${colorClasses}`}
        >
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>

        {change && (
          <span
            className={`flex items-center gap-1 text-sm font-medium ${positive ? 'text-ok' : 'text-danger'}`}
          >
            {positive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {change}
          </span>
        )}

        {pulse && <div className="w-3 h-3 bg-warn rounded-full animate-pulse" />}
      </div>

      <p className="text-sm text-fg-3">{title}</p>

      <p className="text-xl sm:text-2xl font-bold text-fg">
        {value}
        {subtitle && <span className="text-sm font-normal ml-1 text-fg-3">{subtitle}</span>}
      </p>

      {progress !== undefined && (
        <div className="mt-2 h-2 rounded-full overflow-hidden bg-surface-2">
          <div className="h-full bg-ok rounded-full" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
};

// ============================================
// SKELETON LOADER (Private to this file)
// ============================================
const StatCardSkeleton = () => {
  return (
    <div className="rounded-2xl p-6 shadow-sm border animate-pulse bg-raised border-line">
      <div className="flex items-center justify-between mb-4">
        <div className="w-12 h-12 rounded-xl bg-surface-2" />
        <div className="w-16 h-5 rounded bg-surface-2" />
      </div>
      <div className="w-24 h-4 rounded mb-2 bg-surface-2" />
      <div className="w-32 h-7 rounded bg-surface-2" />
    </div>
  );
};

// ============================================
// MAIN COMPONENT (Exported)
// ============================================
const money = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// key = field in GET /secure/api/v1/dashboard/stats; fields the API omits (financials for
// Manager/Staff) are not rendered.
const CARDS = [
  { key: 'todaysOrders', title: "Today's Orders", icon: ShoppingCart },
  {
    key: 'grossOrderValue',
    title: 'Gross Order Value',
    icon: IndianRupee,
    fmt: money,
  },
  {
    key: 'averageOrderValue',
    title: 'Average Order Value',
    icon: IndianRupee,
    fmt: money,
  },
  { key: 'pendingOrders', title: 'Pending', icon: Clock, pulse: true },
  { key: 'activeTables', title: 'Active Tables', icon: Armchair },
  { key: 'unpaidCount', title: 'Unpaid Orders', icon: CreditCard },
  {
    key: 'verifiedCollectedAmount',
    title: 'Verified Collected',
    icon: Wallet,
    fmt: money,
  },
];

const StatsSection = () => {
  const { effectiveBranchId } = useBranch();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
    const handle = () => fetchStats();
    window.addEventListener('restrohub:order-updated', handle);
    const interval = setInterval(handle, 30000);
    return () => {
      window.removeEventListener('restrohub:order-updated', handle);
      clearInterval(interval);
    };
  }, [effectiveBranchId]);

  const fetchStats = async () => {
    if (!effectiveBranchId) return;
    try {
      setError(null);
      const response = await api.get('/secure/api/v1/dashboard/stats', {
        params: { branchId: effectiveBranchId },
      });
      setStats(response.data || {});
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      toast.error('Failed to fetch stats');
      setError('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <AdminSkeleton key={i} variant="stats" />
        ))}
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="bg-danger-bg rounded-2xl p-6 border border-danger-line text-center">
        <p className="text-danger mb-2">{error}</p>
        <button onClick={fetchStats} className="text-sm text-danger underline hover:no-underline">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
      {CARDS.filter((c) => stats?.[c.key] != null).map(({ key, fmt, ...card }) => (
        <StatCard key={key} {...card} value={fmt ? fmt(stats[key]) : stats[key]} />
      ))}
    </div>
  );
};

export default StatsSection;

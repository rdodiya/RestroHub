import { useState, useEffect } from 'react';
import {
  IndianRupee,
  ShoppingCart,
  Clock,
  Armchair,
  CreditCard,
  Wallet,
  GripHorizontal,
} from 'lucide-react';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';

// Signature segmented vertical-tick progress bar from the design system
const TickProgress = ({ filled = 0, total = 24, tone = 'turq' }) => {
  const clampedFilled = Math.max(0, Math.min(total, Math.round(filled)));
  const activeColor =
    tone === 'accent'
      ? 'bg-accent'
      : tone === 'warn'
        ? 'bg-warn'
        : tone === 'rail'
          ? 'bg-turq'
          : 'bg-turq';

  return (
    <div className="mt-4 flex items-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`h-5 flex-1 rounded-[2px] transition-colors duration-200 ${
            idx < clampedFilled ? activeColor : tone === 'rail' ? 'bg-rail-2' : 'bg-surface-2'
          }`}
        />
      ))}
    </div>
  );
};

// Subtle decorative pill bars for the Azure Hero card (echoing the reference Contacts card)
const HeroPillBars = () => {
  const heights = [42, 60, 48, 72, 66, 54, 80, 96];
  return (
    <div className="mt-4 flex h-11 items-end gap-1.5" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`flex-1 rounded-full ${
            i === heights.length - 1 ? 'hatch-on-accent' : 'bg-white/30'
          }`}
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
};

const money = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

// key = field in GET /secure/api/v1/dashboard/stats; fields omitted by RBAC are skipped.
const CARD_META = {
  grossOrderValue: { title: 'Gross order value', icon: IndianRupee, fmt: money },
  todaysOrders: { title: "Today's orders", icon: ShoppingCart },
  averageOrderValue: { title: 'Average order value', icon: IndianRupee, fmt: money },
  pendingOrders: { title: 'Pending orders', icon: Clock },
  activeTables: { title: 'Active tables', icon: Armchair },
  unpaidCount: { title: 'Unpaid orders', icon: CreditCard },
  verifiedCollectedAmount: { title: 'Verified collected', icon: Wallet, fmt: money },
};

const ORDER_PRIORITY = [
  'todaysOrders',
  'pendingOrders',
  'grossOrderValue',
  'verifiedCollectedAmount',
  'activeTables',
  'averageOrderValue',
  'unpaidCount',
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <AdminSkeleton key={i} variant="stats" />
        ))}
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="bento-card border-danger-line bg-danger-bg p-6 text-center">
        <p className="mb-2 text-sm text-danger">{error}</p>
        <button
          onClick={fetchStats}
          className="text-sm font-medium text-danger underline underline-offset-2 hover:no-underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const availableKeys = ORDER_PRIORITY.filter((key) => stats?.[key] != null);
  const todaysOrdersVal = Number(stats?.todaysOrders) || 0;
  const pendingVal = Number(stats?.pendingOrders) || 0;
  const unpaidVal = Number(stats?.unpaidCount) || 0;
  const grossVal = Number(stats?.grossOrderValue) || 0;
  const collectedVal = Number(stats?.verifiedCollectedAmount) || 0;

  const completionRatio =
    todaysOrdersVal > 0 ? Math.max(0, (todaysOrdersVal - pendingVal) / todaysOrdersVal) : 0;
  const collectionRatio = grossVal > 0 ? Math.min(1, collectedVal / grossVal) : 0;

  const primaryKeys = availableKeys.slice(0, 4);
  const secondaryKeys = availableKeys.slice(4);

  const renderCard = (key) => {
    const meta = CARD_META[key];
    const rawValue = stats[key];
    const displayValue = meta.fmt ? meta.fmt(rawValue) : Number(rawValue).toLocaleString('en-IN');

    // Azure blue hero card for Gross Order Value
    if (key === 'grossOrderValue') {
      return (
        <div
          key={key}
          className="flex flex-col justify-between rounded-[20px] bg-accent p-5 text-white shadow-card"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-white/85">{meta.title}</p>
            <span className="inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium text-white">
              Today
            </span>
          </div>
          <p className="mt-3 font-display text-3xl leading-none tabular-nums text-white">
            {displayValue}
          </p>
          <HeroPillBars />
        </div>
      );
    }

    // Dark charcoal accent card for Verified Collected
    if (key === 'verifiedCollectedAmount') {
      const pct = Math.round(collectionRatio * 100);
      return (
        <div
          key={key}
          className="flex flex-col justify-between rounded-[20px] bg-rail p-5 text-rail-fg shadow-card"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-rail-muted">{meta.title}</p>
            <span className="inline-flex items-center rounded-full bg-rail-2 px-2 py-0.5 text-[11px] font-medium tabular-nums text-turq">
              {pct}% settled
            </span>
          </div>
          <p className="mt-3 font-display text-3xl leading-none tabular-nums text-rail-fg">
            {displayValue}
          </p>
          <TickProgress filled={collectionRatio * 20} total={20} tone="rail" />
        </div>
      );
    }

    // Light bento cards with segmented tick bars for key ratios
    const Icon = meta.icon;
    let subLabel = null;
    let tickProps = null;

    if (key === 'todaysOrders') {
      const pct = Math.round(completionRatio * 100);
      subLabel = todaysOrdersVal > 0 ? `${pct}% fulfilled` : 'No orders yet';
      tickProps = { filled: completionRatio * 20, total: 20, tone: 'turq' };
    } else if (key === 'pendingOrders') {
      subLabel = pendingVal > 0 ? 'Needs kitchen attention' : 'All clear';
      const ratio = todaysOrdersVal > 0 ? Math.min(1, pendingVal / todaysOrdersVal) : 0;
      tickProps = { filled: ratio * 20, total: 20, tone: 'accent' };
    } else if (key === 'activeTables') {
      subLabel = 'Currently dining';
    } else if (key === 'averageOrderValue') {
      subLabel = 'Per completed order';
    } else if (key === 'unpaidCount') {
      subLabel = unpaidVal > 0 ? 'Awaiting settlement' : 'All settled';
    }

    return (
      <div key={key} className="bento-card flex flex-col justify-between p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-fg-2">{meta.title}</p>
          <GripHorizontal className="h-4 w-4 text-fg-3/50" aria-hidden="true" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="font-display text-3xl leading-none tabular-nums text-fg">{displayValue}</p>
          {!tickProps && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </span>
          )}
        </div>

        {subLabel && (
          <p
            className={`mt-2 text-xs font-medium ${
              key === 'todaysOrders' && todaysOrdersVal > 0 ? 'text-turq-ink' : 'text-fg-3'
            }`}
          >
            {subLabel}
          </p>
        )}

        {tickProps && <TickProgress {...tickProps} />}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {primaryKeys.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {primaryKeys.map(renderCard)}
        </div>
      )}
      {secondaryKeys.length > 0 && (
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            secondaryKeys.length === 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'
          }`}
        >
          {secondaryKeys.map(renderCard)}
        </div>
      )}
    </div>
  );
};

export default StatsSection;

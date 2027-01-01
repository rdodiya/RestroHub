import { useState, useEffect } from 'react';
import { RefreshCw, AlertCircle, TrendingUp, Calendar } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import { useAdminTheme } from '@context/AdminThemeContext';
import { tokenColor } from '@/utils/themeColor';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';

// ============================================
// MAIN COMPONENT (Exported)
// ============================================
const RevenueChart = () => {
  const [data, setData] = useState([]);
  const [timeRange, setTimeRange] = useState('30'); // '7' | '30' | 'today'
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hidden, setHidden] = useState(false);
  useAdminTheme(); // re-render on theme change so tokenColor() re-reads the variables
  const { effectiveBranchId } = useBranch();

  useEffect(() => {
    fetchRevenue();
    const handleOrderUpdated = () => fetchRevenue();
    window.addEventListener('restrohub:order-updated', handleOrderUpdated);
    const interval = setInterval(fetchRevenue, 30000);
    return () => {
      window.removeEventListener('restrohub:order-updated', handleOrderUpdated);
      clearInterval(interval);
    };
  }, [timeRange, effectiveBranchId]);

  // GET /secure/api/v1/dashboard/trends?branchId&range -> [{ label, value }] (gross order value)
  const fetchRevenue = async () => {
    if (!effectiveBranchId) return;
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/secure/api/v1/dashboard/trends', {
        params: {
          branchId: effectiveBranchId,
          days: timeRange === 'today' ? 1 : Number(timeRange),
        },
      });
      const points = (Array.isArray(response.data) ? response.data : []).map((p) => ({
        day: p.label ?? p.date,
        revenue: Math.round(Number(p.value ?? p.grossOrderValue) || 0),
      }));
      setData(points);
      setTotalRevenue(points.reduce((sum, p) => sum + p.revenue, 0));
    } catch (err) {
      // 403 = role has no financial view: hide the card
      if (err.response?.status === 403) setHidden(true);
      else {
        console.error('Failed to fetch trends:', err);
        toast.error('Failed to fetch trends');
        setError('Failed to load order value trend');
      }
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  if (hidden) return null;

  return (
    <div className="rounded-2xl p-6 shadow-sm border bg-raised border-line">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold truncate text-fg">Gross Order Value Trend</h2>
            <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-ok-bg text-ok shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs mt-0.5 truncate text-fg-3">
            Total: <span className="font-bold text-fg">₹{totalRevenue.toLocaleString()}</span>
          </p>
        </div>

        {/* Time range selector & Refresh */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex rounded-xl p-0.5 border text-xs font-semibold bg-surface-2 border-line">
            {[
              { id: 'today', label: 'Today' },
              { id: '7', label: '7D' },
              { id: '30', label: '30D' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTimeRange(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs btn-press ${
                  timeRange === tab.id ? 'bg-raised text-fg shadow-card' : 'text-fg-2 hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchRevenue}
            disabled={loading}
            title="Refresh revenue data"
            className="p-1.5 rounded-xl border btn-press shrink-0 flex items-center justify-center border-line text-fg-3 hover:text-fg-2 hover:bg-surface-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-accent' : ''}`} />
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        {loading ? (
          <AdminSkeleton variant="chart" />
        ) : error && data.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <AlertCircle className="w-10 h-10 text-danger/50 mb-2" />
            <p className="text-danger text-sm">{error}</p>
            <button
              onClick={fetchRevenue}
              className="text-xs text-danger underline underline-offset-2 mt-1 hover:no-underline"
            >
              Retry
            </button>
          </div>
        ) : data.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-fg-3">
            <Calendar className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No orders for this period</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={tokenColor('accent', 0.18)} />
                  <stop offset="95%" stopColor={tokenColor('accent', 0)} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={tokenColor('line')} />
              <XAxis dataKey="day" stroke={tokenColor('fg-3')} fontSize={12} tickLine={false} />
              <YAxis
                stroke={tokenColor('fg-3')}
                fontSize={12}
                tickLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip
                formatter={(value) => [`₹${Number(value).toLocaleString()}`, 'Gross Order Value']}
                contentStyle={{
                  borderRadius: '12px',
                  border: `1px solid ${tokenColor('line')}`,
                  boxShadow: 'var(--ui-shadow-pop)',
                  backgroundColor: tokenColor('raised'),
                  color: tokenColor('fg'),
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke={tokenColor('accent')}
                strokeWidth={2.5}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default RevenueChart;

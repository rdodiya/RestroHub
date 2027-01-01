import { useState, useEffect } from 'react';
import { RefreshCw, AlertCircle, Calendar } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import api from '@services/common/api';
import AdminSkeleton from '../../AdminSkeleton';
import { useAdminTheme } from '@context/AdminThemeContext';
import { tokenColor } from '@/utils/themeColor';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';

const RevenueChart = () => {
  const [data, setData] = useState([]);
  const [timeRange, setTimeRange] = useState('30'); // '7' | '30' | 'today'
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);
  useAdminTheme();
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

  const peakIndex = data.reduce(
    (best, pt, idx) => (pt.revenue > (data[best]?.revenue ?? -1) ? idx : best),
    0
  );

  return (
    <div className="bento-card flex h-full flex-col p-5 sm:p-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h2 className="truncate text-base font-semibold text-fg">Order value by period</h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-turq-soft px-2.5 py-0.5 text-[11px] font-medium text-turq-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-turq" aria-hidden="true" />
              Live
            </span>
          </div>
          <p className="mt-1 flex items-baseline gap-2 text-xs text-fg-3">
            <span>Total</span>
            <span className="font-display text-lg tabular-nums text-fg">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex rounded-full border border-line bg-surface p-0.5 text-xs font-medium">
            {[
              { id: 'today', label: 'Today' },
              { id: '7', label: '7D' },
              { id: '30', label: '30D' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTimeRange(tab.id)}
                className={`rounded-full px-3 py-1 text-xs btn-press ${
                  timeRange === tab.id
                    ? 'bg-rail text-rail-fg shadow-card'
                    : 'text-fg-2 hover:text-fg'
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
            title="Refresh trend data"
            aria-label="Refresh trend data"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-fg-3 btn-press hover:border-line-strong hover:text-fg"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-accent' : ''}`} />
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64 flex-1">
        {loading ? (
          <AdminSkeleton variant="chart" />
        ) : error && data.length === 0 ? (
          <div className="flex h-full w-full flex-col items-center justify-center">
            <AlertCircle className="mb-2 h-8 w-8 text-danger/60" />
            <p className="text-sm text-danger">{error}</p>
            <button
              onClick={fetchRevenue}
              className="mt-1.5 text-xs font-medium text-danger underline underline-offset-2 hover:no-underline"
            >
              Retry
            </button>
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-full w-full flex-col items-center justify-center text-fg-3">
            <Calendar className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-sm">No orders for this period</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
              onMouseLeave={() => setActiveIndex(null)}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke={tokenColor('line')} />
              <XAxis
                dataKey="day"
                stroke={tokenColor('fg-3')}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke={tokenColor('fg-3')}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
              />
              <Tooltip
                cursor={{ fill: tokenColor('surface-2', 0.6), radius: 8 }}
                formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Order value']}
                contentStyle={{
                  borderRadius: '14px',
                  border: 'none',
                  boxShadow: 'var(--ui-shadow-pop)',
                  backgroundColor: tokenColor('rail'),
                  color: tokenColor('rail-fg'),
                  fontSize: '12px',
                  padding: '8px 12px',
                }}
                labelStyle={{
                  color: tokenColor('rail-muted'),
                  marginBottom: '4px',
                  fontSize: '11px',
                }}
                itemStyle={{ color: tokenColor('turq'), fontWeight: 600 }}
              />
              <Bar
                dataKey="revenue"
                radius={[8, 8, 8, 8]}
                maxBarSize={32}
                onMouseEnter={(_, index) => setActiveIndex(index)}
              >
                {data.map((_, index) => {
                  const isHighlighted =
                    activeIndex === index || (activeIndex === null && index === peakIndex);
                  return (
                    <Cell
                      key={`cell-${index}`}
                      fill={isHighlighted ? tokenColor('accent') : tokenColor('accent', 0.24)}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default RevenueChart;

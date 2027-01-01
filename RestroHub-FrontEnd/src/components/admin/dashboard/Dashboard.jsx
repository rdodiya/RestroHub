import StatsSection from './cards/StatsSection';
import QuickActions from './cards/QuickActions';
import LiveOrders from './cards/LiveOrders';
import TopItems from './cards/TopItems';
import RevenueChart from './cards/RevenueChart';
import { useBranch } from '@context/BranchContext';

const Dashboard = () => {
  const { branches, selectedBranchId } = useBranch();
  const activeBranchName =
    selectedBranchId === 'all'
      ? 'All branches'
      : branches.find((b) => String(b.branchId) === String(selectedBranchId))?.name ||
        'Selected branch';

  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <div className="space-y-5">
      {/* Context header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
            Operations overview
          </h1>
          <p className="mt-1 text-sm text-fg-3">
            {todayLabel} · {activeBranchName}
          </p>
        </div>
      </div>

      {/* KPI Bento Strip */}
      <StatsSection />

      {/* Primary Chart (8 cols) + Ranked Top Items (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RevenueChart />
        </div>
        <div className="lg:col-span-4">
          <TopItems />
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Live Orders Feed */}
      <LiveOrders />
    </div>
  );
};

export default Dashboard;

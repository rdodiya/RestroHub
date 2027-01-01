import StatsSection from './cards/StatsSection';
import QuickActions from './cards/QuickActions';
import LiveOrders from './cards/LiveOrders';
import TopItems from './cards/TopItems';
import RevenueChart from './cards/RevenueChart';

const Dashboard = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-fg">Dashboard</h1>
        <p className="text-fg-3">Welcome back! Here's what's happening today.</p>
      </div>

      {/* Stats */}
      <StatsSection />

      {/* Quick Actions */}
      <QuickActions />

      {/* Revenue Analytics */}
      <RevenueChart />

      <TopItems />

      {/* Live Orders Feed */}
      <LiveOrders />
    </div>
  );
};

export default Dashboard;

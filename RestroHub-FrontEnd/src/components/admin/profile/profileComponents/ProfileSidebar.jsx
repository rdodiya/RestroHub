import {
  User,
  Building2,
  Shield,
  Bell,
  Globe,
  CreditCard,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '@services/common/api';
import { useBranch } from '@context/BranchContext';

const ProfileSidebar = ({ profile, activeSection, onSectionChange }) => {
  const navItems = [
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'restaurant', label: 'Restaurant Info', icon: Building2 },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  // Overview shows live numbers from /dashboard/stats (was hardcoded '-' placeholders).
  const { effectiveBranchId } = useBranch();
  const [live, setLive] = useState(null);

  useEffect(() => {
    if (!effectiveBranchId) return;
    api
      .get('/secure/api/v1/dashboard/stats', { params: { branchId: effectiveBranchId } })
      .then((res) => setLive(res.data || {}))
      .catch(() => setLive(null)); // keep '-' if the user's role cannot read stats
  }, [effectiveBranchId]);

  const stats = [
    { label: "Today's Orders", value: live?.todaysOrders ?? '-' },
    { label: 'Pending', value: live?.pendingOrders ?? '-' },
    { label: 'Active Tables', value: live?.activeTables ?? '-' },
    { label: 'Branches', value: profile.branches || '-' },
  ];

  return (
    <div className="space-y-5">
      {/* Quick Stats */}
      <div className="overflow-hidden rounded-2xl border border-line bg-raised">
        <div className="border-b border-line px-4 py-4 sm:px-5">
          <h3 className="text-sm font-semibold text-fg">Overview</h3>
        </div>
        <div className="grid grid-cols-2 gap-px bg-surface-2">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-raised p-4 text-center">
              <p className="text-lg font-bold text-fg sm:text-xl">{stat.value}</p>
              <p className="text-xs text-fg-3">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="overflow-hidden rounded-2xl border border-line bg-raised">
        <div className="border-b border-line px-4 py-4 sm:px-5">
          <h3 className="text-sm font-semibold text-fg">Settings</h3>
        </div>
        <nav className="p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSectionChange(item.id)}
                className={`
                  flex w-full items-center gap-3 rounded-lg px-3 py-2.5
                  text-sm font-medium transition-colors duration-200
                  ${
                    isActive
                      ? 'bg-accent-soft text-accent-ink'
                      : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
                  }
                `}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-accent-ink' : 'text-fg-3'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Contact Card */}
      <div className="overflow-hidden rounded-2xl border border-line bg-raised">
        <div className="border-b border-line px-4 py-4 sm:px-5">
          <h3 className="text-sm font-semibold text-fg">Contact</h3>
        </div>
        <div className="space-y-3 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft">
              <Mail className="h-4 w-4 text-accent-ink" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fg-3">Email</p>
              <p className="truncate text-sm font-medium text-fg">{profile.email || '-'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft">
              <Phone className="h-4 w-4 text-accent-ink" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fg-3">Phone</p>
              <p className="truncate text-sm font-medium text-fg">{profile.phoneNumber || '-'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft">
              <MapPin className="h-4 w-4 text-accent-ink" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fg-3">Location</p>
              <p className="truncate text-sm font-medium text-fg">
                {profile.location || profile.city || '-'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSidebar;

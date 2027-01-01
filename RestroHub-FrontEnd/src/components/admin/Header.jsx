import { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Bell,
  Search,
  User,
  Settings,
  LogOut,
  HelpCircle,
  ChevronDown,
  X,
  Sun,
  Moon,
  Check,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminTheme } from '@context/AdminThemeContext';
import profileService from '../../services/user/profileService';
import useWebSocketNotifications from '@hooks/useWebSocketNotifications';
import api from '../../services/common/api';
import toast from 'react-hot-toast';
import { clearAuthSession } from '../../services/common/authStorage';
import { useBranch } from '@context/BranchContext';
import useSupportTickets from '@hooks/useSupportTickets';
import { hasAnyRole, readStoredRoles } from '../../utils/auth';

const Header = ({ onMobileMenuClick, collapsed, onCollapseToggle }) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  const { isDark, toggle: toggleAdminTheme } = useAdminTheme();

  const [userProfile, setUserProfile] = useState({
    name: 'Admin User',
    email: 'admin@restrohub.com',
    profileImage: null,
  });

  const handleLogout = async () => {
    try {
      await api.post('/public/api/v1/auth/logout');
    } catch (error) {
      console.error('Logout API failed:', error);
      toast.error('Logout API failed');
    } finally {
      clearAuthSession();
      // Use window.location.href to fully clear React state/memory
      // and prevent trailing async crashes on unmounted components
      window.location.href = '/login';
    }
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Fetch authenticated user for navbar
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await profileService.getCurrentUserProfile();
        setUserProfile({
          name: data.name || '',
          email: data.email || '',
          profileImage: data.profileImage || null,
        });
      } catch (error) {
        console.error('Failed to fetch user for header:', error);
        toast.error('Failed to fetch user for header');
      }
    };
    fetchUser();
  }, []);

  // Live service request notifications via WebSocket
  const { branches, selectedBranchId, effectiveBranchId, handleBranchChange } = useBranch();
  const isSuperAdmin = hasAnyRole(readStoredRoles(), ['SUPER_ADMIN']);
  const serviceRequests = useWebSocketNotifications(isSuperAdmin ? null : effectiveBranchId);
  const supportTickets = useSupportTickets(isSuperAdmin);
  // Superadmin's bell shows Help & Support tickets; restaurant users see live service requests.
  const notifications = isSuperAdmin ? supportTickets.notifications : serviceRequests.notifications;
  const unreadCount = isSuperAdmin ? supportTickets.unreadCount : serviceRequests.unreadCount;
  const completeRequest = isSuperAdmin ? supportTickets.resolve : serviceRequests.completeRequest;

  // Shared class helpers
  const iconBtn =
    'btn-press inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-raised text-fg-2 shadow-card transition-colors duration-150 hover:border-line-strong hover:text-fg';

  const dropdownBase =
    'absolute right-0 top-full z-50 mt-2 animate-fade-up overflow-hidden rounded-2xl border border-line bg-raised shadow-pop';

  const searchBox =
    'items-center gap-2 rounded-full border border-line bg-raised shadow-card transition-colors duration-150 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15';

  const searchInput =
    'w-full border-0 bg-transparent p-0 text-sm text-fg outline-none placeholder:text-fg-3 focus:ring-0';

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/90 backdrop-blur-sm">
      <div className="flex items-center justify-between px-4 py-3 sm:px-5 lg:px-6">
        {/* ============================= */}
        {/* LEFT                          */}
        {/* ============================= */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Mobile Only: Hamburger to open drawer */}
          <button
            onClick={onMobileMenuClick}
            className={`${iconBtn} lg:hidden`}
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Desktop Only: Collapse/Expand toggle */}
          <button
            onClick={onCollapseToggle}
            className="btn-press hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-raised text-fg-2 shadow-card transition-colors duration-150 hover:border-line-strong hover:text-fg lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>

          {/* Search - Desktop */}
          <div className={`hidden px-3.5 py-2 md:flex md:w-60 lg:w-72 ${searchBox}`}>
            <Search className="h-4 w-4 shrink-0 text-fg-3" />
            <input type="text" placeholder="Search" className={searchInput} />
          </div>

          {/* Search - Mobile toggle */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className={`${iconBtn} md:hidden`}
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Branch Selector */}
          <div>
            <select
              value={selectedBranchId}
              onChange={(e) => handleBranchChange(e.target.value)}
              aria-label="Select branch"
              className="max-w-[8.5rem] truncate rounded-full border border-line bg-raised py-2 pl-3.5 pr-8 text-xs font-medium text-fg shadow-card outline-none transition-colors duration-150 hover:border-line-strong focus:border-accent sm:max-w-[13rem]"
            >
              <option value="all">All branches</option>
              {branches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ============================= */}
        {/* RIGHT                         */}
        {/* ============================= */}
        <div className="flex items-center gap-2">
          {/* Signature live-sync indicator */}
          <div className="hidden items-center gap-2 rounded-full border border-line bg-raised px-3 py-1.5 text-xs text-fg-2 shadow-card xl:flex">
            <span className="h-2 w-2 rounded-full bg-turq" aria-hidden="true" />
            <span className="font-medium text-fg">Live sync</span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleAdminTheme}
            className={iconBtn}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setNotifOpen(!notifOpen);
                setProfileOpen(false);
              }}
              className={`relative ${iconBtn}`}
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span
                  className="
                    absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center
                    rounded-full bg-accent px-1 text-[10px] font-semibold text-on-accent tabular-nums
                    ring-2 ring-raised
                  "
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {notifOpen && (
              <div className={`${dropdownBase} w-[calc(100vw-2rem)] max-w-sm sm:w-80`}>
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <h4 className="text-sm font-semibold text-fg">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-ink">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-fg-3">
                      {isSuperAdmin ? 'No open support messages' : 'No active service requests'}
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`
                          flex items-start gap-3 border-b border-line px-4 py-3
                          transition-colors
                          ${notif.unread ? 'bg-accent-soft/40' : ''}
                        `}
                      >
                        <div
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notif.unread ? 'bg-accent' : 'bg-transparent'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-fg">{notif.title}</p>
                          <p className="text-xs text-fg-3">{notif.desc}</p>
                          {notif.detail && (
                            <p className="mt-1 line-clamp-3 whitespace-pre-line text-xs text-fg-2">
                              {notif.detail}
                            </p>
                          )}
                          <p className="mt-0.5 text-xs text-fg-3">{notif.time}</p>
                        </div>
                        <button
                          onClick={() => completeRequest(notif.id)}
                          className="btn-press mt-1 shrink-0 rounded-md bg-ok-bg px-2 py-1 text-xs font-medium text-ok hover:opacity-80"
                          title="Mark as done"
                        >
                          <Check className="inline h-3 w-3 mr-0.5" />
                          Done
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-line px-4 py-2.5 text-center">
                  <span className="text-xs text-fg-3">
                    {isSuperAdmin ? 'Help & Support messages' : 'Live service requests'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="mx-1 hidden h-6 w-px bg-line sm:block" />

          {/* Profile */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotifOpen(false);
              }}
              className="btn-press flex items-center gap-2 rounded-full border border-line bg-raised py-1 pl-1 pr-2 shadow-card transition-colors duration-150 hover:border-line-strong sm:pr-3"
              aria-label="Open profile menu"
            >
              <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-rail text-rail-fg sm:h-8 sm:w-8">
                {userProfile.profileImage ? (
                  <img
                    src={`data:image/jpeg;base64,${userProfile.profileImage}`}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-[9rem] truncate text-xs font-semibold leading-tight text-fg">
                  {userProfile.name}
                </p>
                <p className="max-w-[9rem] truncate text-[11px] leading-tight text-fg-3">
                  {userProfile.email}
                </p>
              </div>

              <ChevronDown
                className={`
                  hidden h-3.5 w-3.5 text-fg-3 transition-transform duration-200 ease-ui sm:block
                  ${profileOpen ? 'rotate-180' : ''}
                `}
              />
            </button>

            {/* Profile Dropdown */}
            {profileOpen && (
              <div className={`${dropdownBase} w-56`}>
                {/* Mobile user info */}
                <div className="border-b border-line px-4 py-3 sm:hidden">
                  <p className="text-sm font-semibold text-fg">{userProfile.name}</p>
                  <p className="text-xs text-fg-3">{userProfile.email}</p>
                </div>

                <div className="py-1">
                  {[
                    { icon: User, label: 'My Profile', path: '/admin/profile' },
                    ...(isSuperAdmin
                      ? [{ icon: Settings, label: 'Settings', path: '/admin/subscriptions' }]
                      : []),
                    { icon: HelpCircle, label: 'Help & Support', path: '/admin/help-support' },
                  ].map((item) => (
                    <button
                      key={item.label}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg"
                      onClick={() => {
                        navigate(item.path);
                        setProfileOpen(false);
                      }}
                    >
                      <item.icon className="h-4 w-4 text-fg-3" />
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="border-t border-line py-1">
                  <button
                    onClick={handleLogout}
                    className="
                      flex w-full items-center gap-2.5 px-4 py-2.5
                      text-sm text-danger hover:bg-danger-bg transition-colors duration-150
                    "
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============================= */}
      {/* MOBILE SEARCH BAR             */}
      {/* ============================= */}
      {searchOpen && (
        <div className="animate-fade-up border-t border-line bg-raised px-4 py-3 md:hidden">
          <div className={`flex px-3 py-2 ${searchBox}`}>
            <Search className="h-4 w-4 shrink-0 text-fg-3" />
            <input type="text" placeholder="Search..." className={searchInput} autoFocus />
            <button
              onClick={() => setSearchOpen(false)}
              className="shrink-0 text-fg-3 transition-colors duration-150 hover:text-fg-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;

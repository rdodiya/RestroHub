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
  const iconBtn = `inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
    isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
  }`;

  const dropdownBase = `absolute right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border shadow-lg ${
    isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'
  }`;

  return (
    <header
      className={`sticky top-0 z-30 border-b ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white'}`}
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-5 lg:px-6">
        {/* ============================= */}
        {/* LEFT                          */}
        {/* ============================= */}
        <div className="flex items-center gap-3">
          {/* 📱 Mobile Only: Hamburger to open drawer */}
          <button
            onClick={onMobileMenuClick}
            className={`${iconBtn} lg:hidden`}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* 🖥️ Desktop Only: Collapse/Expand toggle */}
          <button
            onClick={onCollapseToggle}
            className={`hidden h-9 w-9 items-center justify-center rounded-lg transition-colors lg:inline-flex ${
              isDark ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>

          {/* Search - Desktop */}
          <div
            className={`
              hidden items-center gap-2 rounded-lg border px-4 py-2
              transition-all md:flex md:w-64 lg:w-80
              ${
                isDark
                  ? 'border-gray-600 bg-gray-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-900'
                  : 'border-gray-200 bg-gray-50 focus-within:border-blue-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100'
              }
            `}
          >
            <Search className={`h-4 w-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Search..."
              className={`w-full bg-transparent text-sm outline-none ${
                isDark ? 'text-gray-200 placeholder-gray-500' : 'text-gray-800 placeholder-gray-400'
              }`}
            />
          </div>

          {/* Search - Mobile toggle */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className={`${iconBtn} md:hidden`}
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* Branch Selector */}
          <div className="ml-1 sm:ml-4">
            <select
              value={selectedBranchId}
              onChange={(e) => handleBranchChange(e.target.value)}
              className={`max-w-[7.5rem] truncate rounded-lg border py-1.5 pl-3 pr-8 text-sm outline-none transition-colors sm:max-w-[12rem] ${
                isDark
                  ? 'border-gray-600 bg-gray-700 text-gray-200 focus:border-blue-500'
                  : 'border-gray-200 bg-gray-50 text-gray-700 focus:border-blue-300'
              }`}
            >
              <option value="all">All Branches</option>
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
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleAdminTheme}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
              isDark ? 'text-yellow-400 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
            aria-label="Toggle dark mode"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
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
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span
                  className="
                    absolute right-1 top-1 flex h-4 w-4 items-center justify-center
                    rounded-full bg-red-500 text-[10px] font-bold text-white
                    ring-2 ring-white
                  "
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {notifOpen && (
              <div className={`${dropdownBase} w-[calc(100vw-2rem)] max-w-sm sm:w-80`}>
                <div
                  className={`flex items-center justify-between border-b px-4 py-3 ${isDark ? 'border-gray-700' : 'border-gray-100'}`}
                >
                  <h4
                    className={`text-sm font-semibold ${isDark ? 'text-gray-100' : 'text-gray-900'}`}
                  >
                    Notifications
                  </h4>
                  {unreadCount > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${isDark ? 'bg-blue-900/50 text-blue-400' : 'bg-blue-50 text-blue-700'}`}
                    >
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div
                      className={`px-4 py-8 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
                    >
                      {isSuperAdmin ? 'No open support messages' : 'No active service requests'}
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`
                          flex items-start gap-3 border-b px-4 py-3
                          transition-colors
                          ${
                            isDark
                              ? `border-gray-700 ${notif.unread ? 'bg-blue-900/20' : ''}`
                              : `border-gray-50 ${notif.unread ? 'bg-blue-50/30' : ''}`
                          }
                        `}
                      >
                        <div
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notif.unread ? 'bg-blue-500' : 'bg-transparent'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-medium ${isDark ? 'text-gray-100' : 'text-gray-900'}`}
                          >
                            {notif.title}
                          </p>
                          <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {notif.desc}
                          </p>
                          {notif.detail && (
                            <p
                              className={`mt-1 line-clamp-3 whitespace-pre-line text-xs ${isDark ? 'text-gray-300' : 'text-gray-600'}`}
                            >
                              {notif.detail}
                            </p>
                          )}
                          <p
                            className={`mt-0.5 text-xs ${isDark ? 'text-gray-600' : 'text-gray-400'}`}
                          >
                            {notif.time}
                          </p>
                        </div>
                        <button
                          onClick={() => completeRequest(notif.id)}
                          className={`mt-1 shrink-0 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                            isDark
                              ? 'bg-green-900/40 text-green-400 hover:bg-green-900/60'
                              : 'bg-green-50 text-green-700 hover:bg-green-100'
                          }`}
                          title="Mark as done"
                        >
                          <Check className="inline h-3 w-3 mr-0.5" />
                          Done
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div
                  className={`border-t px-4 py-2.5 text-center ${isDark ? 'border-gray-700' : 'border-gray-100'}`}
                >
                  <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    {isSuperAdmin ? 'Help & Support messages' : 'Live service requests'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Divider */}
          <div
            className={`mx-1 hidden h-6 w-px sm:block ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}
          />

          {/* Profile */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotifOpen(false);
              }}
              className={`flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors sm:px-2 sm:py-1.5 ${
                isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'
              }`}
            >
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-blue-600 sm:h-9 sm:w-9">
                {userProfile.profileImage ? (
                  <img
                    src={`data:image/jpeg;base64,${userProfile.profileImage}`}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4 text-white" />
                )}
              </div>

              <div className="hidden text-left sm:block">
                <p
                  className={`text-sm font-semibold ${isDark ? 'text-gray-100' : 'text-gray-900'}`}
                >
                  {userProfile.name}
                </p>
                <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                  {userProfile.email}
                </p>
              </div>

              <ChevronDown
                className={`
                  hidden h-4 w-4 transition-transform duration-200 sm:block
                  ${isDark ? 'text-gray-600' : 'text-gray-400'}
                  ${profileOpen ? 'rotate-180' : ''}
                `}
              />
            </button>

            {/* Profile Dropdown */}
            {profileOpen && (
              <div className={`${dropdownBase} w-56`}>
                {/* Mobile user info */}
                <div
                  className={`border-b px-4 py-3 sm:hidden ${isDark ? 'border-gray-700' : 'border-gray-100'}`}
                >
                  <p
                    className={`text-sm font-semibold ${isDark ? 'text-gray-100' : 'text-gray-900'}`}
                  >
                    {userProfile.name}
                  </p>
                  <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    {userProfile.email}
                  </p>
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
                      className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                        isDark
                          ? 'text-gray-300 hover:bg-gray-700'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                      onClick={() => {
                        navigate(item.path);
                        setProfileOpen(false);
                      }}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className={`border-t py-1 ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                  <button
                    onClick={handleLogout}
                    className="
                      flex w-full items-center gap-2.5 px-4 py-2.5
                      text-sm text-red-500 hover:bg-red-500/10 transition-colors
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
        <div
          className={`border-t px-4 py-3 md:hidden ${isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-white'}`}
        >
          <div
            className={`
              flex items-center gap-2 rounded-lg border px-3 py-2
              ${
                isDark
                  ? 'border-gray-600 bg-gray-700 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-900'
                  : 'border-gray-200 bg-gray-50 focus-within:border-blue-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100'
              }
            `}
          >
            <Search className={`h-4 w-4 shrink-0 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Search..."
              className={`w-full bg-transparent text-sm outline-none ${
                isDark ? 'text-gray-200 placeholder-gray-500' : 'text-gray-800 placeholder-gray-400'
              }`}
              autoFocus
            />
            <button
              onClick={() => setSearchOpen(false)}
              className={`shrink-0 ${isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600'}`}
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

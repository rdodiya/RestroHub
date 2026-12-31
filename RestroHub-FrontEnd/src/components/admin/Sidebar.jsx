import { NavLink, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingCart,
  Store,
  Megaphone,
  CreditCard,
  ChevronDown,
  X,
  Building2,
  Globe,
  QrCode,
  ChevronsLeft,
  ChevronsRight,
  ChefHat,
  Users,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useBranch } from '@context/BranchContext';
import { canAccessPath, readStoredRoles, roleLabel } from '../../utils/auth';

const Sidebar = ({ open, setOpen, collapsed, setCollapsed }) => {
  const location = useLocation();
  const sidebarRef = useRef(null);
  const roles = readStoredRoles();
  const { branches, selectedBranchId } = useBranch();
  const restaurantName = branches[0]?.restaurant?.name || roleLabel(roles);
  const branchLabel = branches.length
    ? branches.find((b) => String(b.branchId) === String(selectedBranchId))?.name || 'All branches'
    : '';

  const [expandedMenus, setExpandedMenus] = useState({
    store: false,
    marketing: false,
  });

  // Auto-expand active parent on mount
  useEffect(() => {
    if (location.pathname.startsWith('/admin/store')) {
      setExpandedMenus((prev) => ({ ...prev, store: true }));
    }
    if (location.pathname.startsWith('/admin/marketing')) {
      setExpandedMenus((prev) => ({ ...prev, marketing: true }));
    }
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const toggleMenu = (menu) => {
    if (collapsed) {
      setCollapsed(false);
      setTimeout(() => {
        setExpandedMenus((prev) => ({ ...prev, [menu]: true }));
      }, 300);
      return;
    }
    setExpandedMenus((prev) => ({ ...prev, [menu]: !prev[menu] }));
  };

  // ============================================
  // NAV CONFIG
  // ============================================
  const navSections = [
    {
      label: 'Menu',
      items: [
        { type: 'link', name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { type: 'link', name: 'Kitchen Display', path: '/admin/kds', icon: ChefHat },
        { type: 'link', name: 'Menus', path: '/admin/menus', icon: UtensilsCrossed },
        { type: 'link', name: 'Orders', path: '/admin/orders', icon: ShoppingCart },
      ],
    },
    {
      label: 'Management',
      items: [
        { type: 'link', name: 'User Roles', path: '/admin/role-management', icon: Users },
        {
          type: 'expandable',
          name: 'Store',
          icon: Store,
          menuKey: 'store',
          children: [{ name: 'Branches', path: '/admin/store/branches', icon: Building2 }],
        },
        {
          type: 'expandable',
          name: 'Marketing',
          icon: Megaphone,
          menuKey: 'marketing',
          children: [
            { name: 'Website', path: '/admin/marketing/website', icon: Globe },
            //{ name: 'QR Display', path: '/admin/marketing/qr-display', icon: QrCode },
          ],
        },
      ],
    },
    {
      label: 'Payments',
      items: [{ type: 'link', name: 'UPI Links', path: '/admin/upi-links', icon: CreditCard }],
    },
    {
      label: 'Platform',
      items: [
        { type: 'link', name: 'Subscriptions', path: '/admin/subscriptions', icon: ShieldCheck },
        {
          type: 'link',
          name: 'Registration Requests',
          path: '/admin/registration-requests',
          icon: UserCheck,
        },
      ],
    },
  ];

  const canViewItem = (item) => !item.path || canAccessPath(roles, item.path);

  const visibleNavSections = navSections
    .map((section) => ({
      ...section,
      items: section.items
        .map((item) => {
          if (item.type !== 'expandable') return item;
          return {
            ...item,
            children: item.children.filter(canViewItem),
          };
        })
        .filter(
          (item) => canViewItem(item) && (item.type !== 'expandable' || item.children.length > 0)
        ),
    }))
    .filter((section) => section.items.length > 0);

  // ============================================
  // SINGLE NAV LINK
  // ============================================
  const SidebarLink = ({ item }) => {
    const Icon = item.icon;

    return (
      <li>
        <NavLink
          to={item.path}
          className={({ isActive }) => `
            group relative flex items-center rounded-lg
            btn-press
            ${collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'}
            ${
              isActive
                ? 'bg-accent-soft text-accent-ink font-medium'
                : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
            }
          `}
        >
          {({ isActive }) => (
            <>
              {/* Left active bar */}
              {isActive && (
                <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent" />
              )}

              <Icon
                className={`h-5 w-5 shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-accent' : 'text-fg-3 group-hover:text-fg-2'
                }`}
              />

              {!collapsed && <span className="truncate text-sm">{item.name}</span>}

              {/* Tooltip - collapsed only */}
              {collapsed && (
                <div
                  className={`
                    invisible absolute left-full top-1/2 z-[100] ml-3
                    -translate-y-1/2 whitespace-nowrap rounded-lg
                    border px-3 py-1.5
                    text-xs font-medium shadow-pop
                    group-hover:visible
                    border-line bg-raised text-fg-2
                  `}
                >
                  {item.name}
                </div>
              )}
            </>
          )}
        </NavLink>
      </li>
    );
  };

  // ============================================
  // EXPANDABLE MENU
  // ============================================
  const SidebarExpandable = ({ item }) => {
    const Icon = item.icon;
    const isExpanded = expandedMenus[item.menuKey];
    const isParentActive = item.children.some((child) => location.pathname.startsWith(child.path));

    return (
      <li>
        {/* Parent button */}
        <button
          onClick={() => toggleMenu(item.menuKey)}
          className={`
            group relative flex w-full items-center rounded-lg
            btn-press
            ${collapsed ? 'justify-center px-2 py-2.5' : 'justify-between gap-3 px-3 py-2.5'}
            ${
              isParentActive
                ? 'bg-accent-soft text-accent-ink font-medium'
                : 'text-fg-2 hover:bg-surface-2 hover:text-fg'
            }
          `}
        >
          <div className="flex items-center gap-3">
            {isParentActive && (
              <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent" />
            )}

            <Icon
              className={`h-5 w-5 shrink-0 transition-colors duration-150 ${
                isParentActive ? 'text-accent' : 'text-fg-3 group-hover:text-fg-2'
              }`}
            />

            {!collapsed && <span className="truncate text-sm">{item.name}</span>}
          </div>

          {!collapsed && (
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-fg-3 transition-transform duration-200 ease-ui ${
                isExpanded ? 'rotate-0' : '-rotate-90'
              }`}
            />
          )}

          {/* Tooltip - collapsed only */}
          {collapsed && (
            <div
              className={`
                invisible absolute left-full top-1/2 z-[100] ml-3
                -translate-y-1/2 whitespace-nowrap rounded-lg
                border px-3 py-1.5
                text-xs font-medium shadow-pop
                group-hover:visible
                border-line bg-raised text-fg-2
              `}
            >
              {item.name}
            </div>
          )}
        </button>

        {/* Children */}
        {isExpanded && !collapsed && (
          <ul className="ml-4 mt-1 animate-fade-up space-y-0.5 border-l-2 border-line pl-3">
            {item.children.map((child) => {
              const ChildIcon = child.icon;
              return (
                <li key={child.path}>
                  <NavLink
                    to={child.path}
                    className={({ isActive }) => `
                      flex items-center gap-3 rounded-lg px-3 py-2
                      text-sm btn-press
                      ${
                        isActive
                          ? 'bg-accent-soft font-medium text-accent-ink'
                          : 'text-fg-3 hover:bg-surface-2 hover:text-fg'
                      }
                    `}
                  >
                    <ChildIcon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{child.name}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <>
      {/* Mobile Overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-scrim/60 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`
          absolute inset-y-0 left-0 z-50 flex flex-col
          border-r overflow-x-hidden overflow-y-hidden
          transition-transform duration-200 ease-ui

          /* Mobile: slide in/out */
          ${open ? 'translate-x-0' : '-translate-x-full'}
          w-72

          /* Desktop: always visible, no translate */
          lg:static lg:translate-x-0
          ${collapsed ? 'lg:w-[80px]' : 'lg:w-72'}

          border-line bg-raised
        `}
      >
        {/* ================================= */}
        {/* LOGO                              */}
        {/* ================================= */}
        <div
          className={`
            flex shrink-0 items-center border-b border-line
            ${collapsed ? 'justify-center px-2 py-5' : 'justify-between px-4 py-5'}
          `}
        >
          <div
            className={`
              flex items-center
              ${collapsed ? 'justify-center' : 'gap-3'}
            `}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent">
              <UtensilsCrossed className="h-5 w-5 text-on-accent" />
            </div>

            {!collapsed && (
              <div>
                <h1 className="text-lg font-bold text-fg">Restroly</h1>
                <p className="text-xs text-fg-3">Admin Panel</p>
              </div>
            )}
          </div>

          {/* Close - mobile only */}
          <button
            onClick={() => setOpen(false)}
            className={`
              inline-flex h-8 w-8 items-center justify-center
              rounded-lg lg:hidden
              btn-press text-fg-2 hover:bg-surface-2 hover:text-fg
            `}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ================================= */}
        {/* NAVIGATION                        */}
        {/* ================================= */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {visibleNavSections.map((section, sectionIndex) => (
            <div key={section.label} className={sectionIndex > 0 ? 'mt-4' : ''}>
              {/* Section Label */}
              {!collapsed ? (
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-fg-3">
                  {section.label}
                </p>
              ) : (
                sectionIndex > 0 && <div className="mx-auto my-3 w-8 border-t border-line" />
              )}

              {/* Items */}
              <ul className="space-y-1">
                {section.items.map((item) =>
                  item.type === 'expandable' ? (
                    <SidebarExpandable key={item.menuKey} item={item} />
                  ) : (
                    <SidebarLink key={item.path} item={item} />
                  )
                )}
              </ul>
            </div>
          ))}
        </div>

        {/* ================================= */}
        {/* COLLAPSE TOGGLE - Desktop only    */}
        {/* ================================= */}
        <div className="hidden shrink-0 border-t border-line px-3 py-3 lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`
              flex w-full items-center rounded-lg
              text-sm font-medium
              btn-press
              ${collapsed ? 'justify-center px-2 py-2' : 'gap-2 px-3 py-2'}
              bg-surface text-fg-2 hover:bg-surface-2 hover:text-fg
            `}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>

        {/* ================================= */}
        {/* RESTAURANT INFO                   */}
        {/* ================================= */}
        <div className="shrink-0 border-t border-line bg-surface px-3 py-3">
          <div
            className={`
              flex items-center rounded-xl border border-line bg-raised shadow-card
              ${collapsed ? 'justify-center p-2' : 'gap-3 p-2.5'}
            `}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft">
              <Store className="h-4 w-4 text-accent" />
            </div>

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-fg">{restaurantName}</p>
                <p className="text-xs text-fg-3">{branchLabel}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

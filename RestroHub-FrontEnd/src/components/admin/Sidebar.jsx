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
            group relative flex items-center rounded-xl
            btn-press transition-colors duration-150
            ${collapsed ? 'mx-auto h-10 w-10 justify-center' : 'h-10 gap-3 px-3'}
            ${
              isActive
                ? 'bg-rail-fg text-rail font-medium shadow-card'
                : 'text-rail-muted hover:bg-rail-2 hover:text-rail-fg'
            }
          `}
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-rail' : 'text-rail-muted group-hover:text-rail-fg'
                }`}
                strokeWidth={1.75}
              />

              {!collapsed && <span className="truncate text-sm">{item.name}</span>}

              {/* Tooltip - collapsed only */}
              {collapsed && (
                <div
                  className="
                    invisible absolute left-full top-1/2 z-[100] ml-3
                    -translate-y-1/2 whitespace-nowrap rounded-lg
                    border border-line bg-raised px-2.5 py-1.5
                    text-xs font-medium text-fg shadow-pop
                    group-hover:visible
                  "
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
            group relative flex w-full items-center rounded-xl
            btn-press transition-colors duration-150
            ${collapsed ? 'mx-auto h-10 w-10 justify-center' : 'h-10 justify-between gap-3 px-3'}
            ${
              isParentActive
                ? 'bg-rail-2 text-rail-fg font-medium'
                : 'text-rail-muted hover:bg-rail-2 hover:text-rail-fg'
            }
          `}
        >
          <div className="flex items-center gap-3">
            <Icon
              className={`h-[18px] w-[18px] shrink-0 transition-colors duration-150 ${
                isParentActive ? 'text-turq' : 'text-rail-muted group-hover:text-rail-fg'
              }`}
              strokeWidth={1.75}
            />

            {!collapsed && <span className="truncate text-sm">{item.name}</span>}
          </div>

          {!collapsed && (
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-rail-muted transition-transform duration-200 ease-ui ${
                isExpanded ? 'rotate-0' : '-rotate-90'
              }`}
            />
          )}

          {/* Tooltip - collapsed only */}
          {collapsed && (
            <div
              className="
                invisible absolute left-full top-1/2 z-[100] ml-3
                -translate-y-1/2 whitespace-nowrap rounded-lg
                border border-line bg-raised px-2.5 py-1.5
                text-xs font-medium text-fg shadow-pop
                group-hover:visible
              "
            >
              {item.name}
            </div>
          )}
        </button>

        {/* Children */}
        {isExpanded && !collapsed && (
          <ul className="ml-5 mt-1 animate-fade-up space-y-1 border-l border-rail-2 pl-3">
            {item.children.map((child) => {
              const ChildIcon = child.icon;
              return (
                <li key={child.path}>
                  <NavLink
                    to={child.path}
                    className={({ isActive }) => `
                      flex h-9 items-center gap-2.5 rounded-lg px-2.5
                      text-sm btn-press transition-colors duration-150
                      ${
                        isActive
                          ? 'bg-rail-fg font-medium text-rail'
                          : 'text-rail-muted hover:bg-rail-2 hover:text-rail-fg'
                      }
                    `}
                  >
                    <ChildIcon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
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
          overflow-x-hidden overflow-y-hidden
          transition-transform duration-200 ease-ui
          bg-rail text-rail-fg

          /* Mobile: slide in/out */
          ${open ? 'translate-x-0' : '-translate-x-full'}
          w-64

          /* Desktop: floating dark charcoal rail */
          lg:static lg:m-3 lg:mr-0 lg:h-[calc(100vh-1.5rem)] lg:translate-x-0 lg:rounded-[20px] lg:shadow-pop
          ${collapsed ? 'lg:w-[72px]' : 'lg:w-64'}
        `}
      >
        {/* ================================= */}
        {/* LOGO                              */}
        {/* ================================= */}
        <div
          className={`
            flex shrink-0 items-center border-b border-rail-2
            ${collapsed ? 'justify-center px-2 py-5' : 'justify-between px-4 py-5'}
          `}
        >
          <div
            className={`
              flex items-center
              ${collapsed ? 'justify-center' : 'gap-3'}
            `}
          >
            {/* Clean flat brand mark inspired by the 3-dot cluster */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rail-2">
              <span className="grid grid-cols-2 gap-1" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-rail-fg" />
                <span className="h-2 w-2 rounded-full bg-turq" />
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span className="h-2 w-2 rounded-full bg-rail-fg/40" />
              </span>
            </div>

            {!collapsed && (
              <div>
                <h1 className="font-display text-base leading-tight text-rail-fg">Restroly</h1>
                <p className="text-[11px] text-rail-muted">Operations</p>
              </div>
            )}
          </div>

          {/* Close - mobile only */}
          <button
            onClick={() => setOpen(false)}
            className="
              inline-flex h-8 w-8 items-center justify-center
              rounded-lg lg:hidden
              btn-press text-rail-muted hover:bg-rail-2 hover:text-rail-fg
            "
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ================================= */}
        {/* NAVIGATION                        */}
        {/* ================================= */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {visibleNavSections.map((section, sectionIndex) => (
            <div key={section.label} className={sectionIndex > 0 ? 'mt-5' : ''}>
              {/* Section Label */}
              {!collapsed ? (
                <p className="mb-2 px-3 text-[11px] font-medium text-rail-muted">{section.label}</p>
              ) : (
                sectionIndex > 0 && <div className="mx-auto my-3 w-7 border-t border-rail-2" />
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
        <div className="hidden shrink-0 border-t border-rail-2 px-3 py-3 lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`
              flex w-full items-center rounded-xl
              text-xs font-medium
              btn-press transition-colors duration-150
              ${collapsed ? 'mx-auto h-9 w-9 justify-center' : 'h-9 gap-2 px-3'}
              bg-rail-2/70 text-rail-muted hover:bg-rail-2 hover:text-rail-fg
            `}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Collapse rail</span>
              </>
            )}
          </button>
        </div>

        {/* ================================= */}
        {/* RESTAURANT INFO                   */}
        {/* ================================= */}
        <div className="shrink-0 border-t border-rail-2 px-3 py-3">
          <div
            className={`
              flex items-center rounded-xl bg-rail-2/80
              ${collapsed ? 'justify-center p-2' : 'gap-2.5 p-2.5'}
            `}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/20 text-turq">
              <Store className="h-4 w-4" strokeWidth={1.75} />
            </div>

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-rail-fg">{restaurantName}</p>
                <p className="truncate text-[11px] text-rail-muted">{branchLabel}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

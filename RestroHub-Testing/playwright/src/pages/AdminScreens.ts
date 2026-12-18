import { expect, type Page } from '@playwright/test';
import type { Role } from '../support/fixtures';

/** Admin routes with who may open them (utils/auth.js ROUTE_ACCESS, PRD 2.2/2.3). */
export const ROUTES: { path: string; label: string; allowed: Role[]; marker: RegExp }[] = [
  { path: '/admin/dashboard', label: 'dashboard', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'], marker: /Quick Actions/ },
  { path: '/admin/menus', label: 'menus', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'], marker: /Menu Management/ },
  { path: '/admin/orders', label: 'orders', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'], marker: /^Orders$/ },
  { path: '/admin/kds', label: 'kitchen display', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'], marker: /Kitchen Display System/ },
  { path: '/admin/store/branches', label: 'branches', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'], marker: /^Branches$/ },
  { path: '/admin/store/branches/:branchId/tables', label: 'tables', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'], marker: /^Tables$/ },
  { path: '/admin/marketing/website', label: 'website', allowed: ['SUPER_ADMIN', 'ADMIN'], marker: /Website/ },
  { path: '/admin/upi-links', label: 'UPI links', allowed: ['SUPER_ADMIN', 'ADMIN'], marker: /UPI/ },
  { path: '/admin/subscriptions', label: 'subscriptions', allowed: ['SUPER_ADMIN'], marker: /Subscription Management/ },
  { path: '/admin/registration-requests', label: 'registration requests', allowed: ['SUPER_ADMIN'], marker: /Registration Requests/ },
  { path: '/admin/role-management', label: 'role management', allowed: ['SUPER_ADMIN'], marker: /User Role Management/ },
  { path: '/admin/profile', label: 'profile', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'], marker: /Personal Information/ },
  { path: '/admin/help-support', label: 'help and support', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'], marker: /Help & Support/ },
];

export const HOME: Partial<Record<Role, string>> = { ADMIN: '/admin/dashboard', MANAGER: '/admin/dashboard', STAFF: '/admin/kds' };

export class AdminScreens {
  constructor(private page: Page) {}

  async goto(path: string) {
    await this.page.goto(path, { waitUntil: 'networkidle' });
  }

  sidebarLink(name: string | RegExp) { return this.page.getByRole('complementary').getByRole('link', { name }); }
  sidebarLinks() { return this.page.getByRole('complementary').getByRole('link'); }
  branchSelector() { return this.page.getByRole('banner').getByRole('combobox'); }
  heading(name: string | RegExp) { return this.page.getByRole('heading', { name }); }

  // menus
  addItem() { return this.page.getByRole('button', { name: 'Add Item' }); }
  createMenu() { return this.page.getByRole('button', { name: 'Create Menu' }); }
  addCategory() { return this.page.getByRole('button', { name: 'Add Category' }); }
  foodEditButtons() { return this.page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }); }
  // branches and tables
  addBranch() { return this.page.getByRole('button', { name: 'Add Branch' }); }
  addTable() { return this.page.getByRole('button', { name: 'Add Table' }); }

  async expectOnRoute(path: string) {
    await expect(this.page).toHaveURL(new RegExp(`${path.replace(/[/.]/g, '\\$&')}$`));
  }
}

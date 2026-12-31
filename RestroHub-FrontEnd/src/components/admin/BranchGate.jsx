import { Link, useLocation } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useBranch } from '@context/BranchContext';

// Pages whose data belongs to a branch. A newly approved restaurant has none until the owner adds one.
const BRANCH_PAGES = [
  '/admin/dashboard',
  '/admin/menus',
  '/admin/orders',
  '/admin/kds',
  '/admin/upi-links',
  '/admin/marketing',
];

const BranchGate = ({ children }) => {
  const { branches, loading } = useBranch();
  const { pathname } = useLocation();

  const needsBranch = BRANCH_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (loading || !needsBranch || branches.length > 0) return children;

  return (
    <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-line bg-raised p-10 text-center text-fg shadow-card">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-accent-soft">
        <Store className="h-7 w-7 text-accent" />
      </div>
      <h2 className="text-xl font-bold">Create your first branch</h2>
      <p className="mt-2 text-sm text-fg-3">
        Your restaurant is ready, but it has no branch yet. Menus, orders and the kitchen display
        are set up per branch, so add one to get started.
      </p>
      <Link
        to="/admin/store/branches"
        className="btn-press mt-6 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:bg-accent-hover"
      >
        Add a branch
      </Link>
    </div>
  );
};

export default BranchGate;

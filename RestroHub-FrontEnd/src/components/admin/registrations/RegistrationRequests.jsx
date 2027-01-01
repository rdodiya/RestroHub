import { useCallback, useEffect, useState } from 'react';
import FieldHint from '@components/common/FieldHint';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import api from '@services/common/api';
import { hasAnyRole, normalizeRole, readStoredRoles } from '../../../utils/auth';

const BASE = '/secure/api/v1/admin/registration-requests';
// Never grantable from this page (backend rejects SUPER_ADMIN; CUSTOMER is the public default).
const EXCLUDED_ROLES = ['SUPER_ADMIN', 'CUSTOMER'];

// Superadmin review queue for self-service sign-ups (email already verified).
export default function RegistrationRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [roles, setRoles] = useState({}); // requestId -> chosen role (join requests)
  const [roleOptions, setRoleOptions] = useState([]);
  const [rejecting, setRejecting] = useState(null); // { id, note }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, roleRes] = await Promise.all([api.get(BASE), api.get('/api/v1/roles/active')]);
      setRequests(res.data);
      setRoleOptions(
        [...new Set(roleRes.data.data.map((r) => normalizeRole(r.name)))].filter(
          (name) => !EXCLUDED_ROLES.includes(name)
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load registration requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!hasAnyRole(readStoredRoles(), ['SUPER_ADMIN'])) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const act = async (id, action, body, success) => {
    setBusyId(id);
    try {
      await api.post(`${BASE}/${id}/${action}`, body);
      toast.success(success);
      setRejecting(null);
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || `Unable to ${action} request`);
    } finally {
      setBusyId(null);
    }
  };

  const approve = (r) => {
    if (!r.newRestaurant && !roles[r.id]) {
      toast.error('Choose a role for this user first');
      return;
    }
    act(
      r.id,
      'approve',
      { roleName: r.newRestaurant ? undefined : roles[r.id] },
      r.newRestaurant ? 'Restaurant created and owner assigned' : 'Role assigned'
    );
  };

  return (
    <div className="sm:p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl leading-tight text-fg sm:text-[28px]">
            Registration requests
          </h1>
          <p className="mt-1 text-sm text-fg-3">
            Verified sign-ups waiting for approval. Users are emailed on your decision.
          </p>
        </div>
        <button
          onClick={load}
          className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-raised px-4 py-2 text-sm font-medium text-fg shadow-card btn-press hover:border-line-strong hover:bg-surface-2"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-accent-ink" />
        </div>
      ) : requests.length === 0 ? (
        <div className="bento-card py-16 text-center text-sm text-fg-3">No pending requests</div>
      ) : (
        <ul className="space-y-4">
          {requests.map((r) => (
            <li key={r.id} className="bento-card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-fg">
                    {r.name} <span className="font-normal text-fg-3">({r.email})</span>
                  </p>
                  <p className="text-sm text-fg-2">
                    {r.newRestaurant ? 'New restaurant: ' : 'Join existing restaurant: '}
                    <b>{r.requestedRestaurant}</b>
                  </p>
                  <p className="text-xs text-fg-3">
                    Requested {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!r.newRestaurant && (
                    <select
                      value={roles[r.id] || ''}
                      onChange={(e) => setRoles((p) => ({ ...p, [r.id]: e.target.value }))}
                      className="rounded-lg border border-line-strong bg-transparent px-3 py-2 text-sm"
                    >
                      <option value="">Select role…</option>
                      {roleOptions.map((role) => (
                        <option key={role} value={role} className="text-fg">
                          {role}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    disabled={busyId === r.id}
                    onClick={() => approve(r)}
                    className="flex items-center gap-1 rounded-lg bg-ok px-3 py-2 text-sm font-medium text-canvas hover:opacity-90 btn-press disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Check size={16} /> Approve
                  </button>
                  <button
                    disabled={busyId === r.id}
                    onClick={() => setRejecting({ id: r.id, note: '' })}
                    className="flex items-center gap-1 rounded-lg bg-danger px-3 py-2 text-sm font-medium text-canvas hover:opacity-90 btn-press disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <X size={16} /> Reject
                  </button>
                </div>
              </div>

              {rejecting?.id === r.id && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <input
                      value={rejecting.note}
                      onChange={(e) => setRejecting({ id: r.id, note: e.target.value })}
                      maxLength={500}
                      placeholder="Reason (optional, included in the email)"
                      aria-describedby={`hint-reject-reason-${r.id}`}
                      className="w-full rounded-lg border border-line-strong bg-transparent py-2 pl-3 pr-10 text-sm"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2">
                      <FieldHint
                        id={`hint-reject-reason-${r.id}`}
                        label="Reason"
                        text="Up to 500 characters"
                        align="end"
                      />
                    </span>
                  </div>
                  <button
                    disabled={busyId === r.id}
                    onClick={() =>
                      act(r.id, 'reject', { note: rejecting.note }, 'Request rejected')
                    }
                    className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-canvas hover:opacity-90 btn-press disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Confirm reject
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

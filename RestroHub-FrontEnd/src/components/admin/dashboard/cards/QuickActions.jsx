import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  CheckCheck,
  Edit3,
  Send,
  Download,
  Loader2,
  X,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@services/common/api';
import { useBranch } from '@context/BranchContext';

// ============================================
// ACTION BUTTON (Private to this file)
// ============================================
const ActionButton = ({ label, icon: Icon, onClick, loading: isLoading, primary }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={isLoading}
    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium btn-press disabled:cursor-not-allowed disabled:opacity-50 ${
      primary
        ? 'bg-rail text-rail-fg hover:bg-rail-2'
        : 'border border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-2'
    }`}
  >
    {isLoading ? (
      <Loader2 className={`h-4 w-4 animate-spin ${primary ? 'text-turq' : 'text-accent'}`} />
    ) : (
      <Icon className={`h-4 w-4 ${primary ? 'text-turq' : 'text-accent-ink'}`} strokeWidth={1.75} />
    )}
    <span>{label}</span>
  </button>
);

// ============================================
// MAIN COMPONENT (Exported)
// ============================================
const QuickActions = () => {
  const navigate = useNavigate();
  const [loadingAction, setLoadingAction] = useState(null);
  const { effectiveBranchId } = useBranch();

  // WhatsApp Broadcast Modal State
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState(
    'Special Offer today at Restroly! Enjoy 20% off on all main courses. Show this message at your table to redeem.'
  );
  const [targetAudience, setTargetAudience] = useState('active'); // 'active' | 'custom'
  const [customPhone, setCustomPhone] = useState('');
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);

  // ------------------------------------
  // ACTION HANDLERS
  // ------------------------------------

  // 1. New Order -> Navigates to /admin/orders and triggers POS Create Order drawer
  const handleNewOrder = () => {
    try {
      setLoadingAction('new-order');
      navigate('/admin/orders', { state: { openCreateOrder: true } });
    } catch (err) {
      console.error('Failed to create order:', err);
      toast.error('Failed to create order');
    } finally {
      setLoadingAction(null);
    }
  };

  // 2. Mark All Ready -> Batch updates PREPARING / PENDING orders to READY
  const handleMarkAllReady = async () => {
    try {
      setLoadingAction('mark-ready');
      const branchToUse = effectiveBranchId;
      if (!branchToUse) return;

      const response = await api.put(`/secure/api/v1/orders/branch/${branchToUse}/mark-all-ready`);
      const data = response.data || {};
      const count = data.count ?? 0;

      // Immediately notify LiveOrders component & other listeners
      window.dispatchEvent(new CustomEvent('restrohub:order-updated'));

      if (count > 0) {
        toast.success(`Successfully marked ${count} order(s) as ready!`, { icon: '🍽️' });
      } else {
        toast('No active orders in kitchen to mark as ready', { icon: 'ℹ️' });
      }
    } catch (err) {
      console.error('Failed to mark orders ready:', err);
      toast.error(err.response?.data?.message || 'Failed to update active orders');
    } finally {
      setLoadingAction(null);
    }
  };

  // 3. Menu Editor -> Navigate to /admin/menus
  const handleMenuEditor = () => {
    navigate('/admin/menus');
  };

  // 4. Send Broadcast -> Open modal
  const handleOpenBroadcast = () => {
    setIsBroadcastOpen(true);
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) {
      toast.error('Please enter a message for the broadcast');
      return;
    }

    try {
      setIsSendingBroadcast(true);

      // If custom phone provided, send to that phone
      let recipientCount = 1;
      if (targetAudience === 'custom') {
        if (!customPhone.trim()) {
          toast.error('Please enter recipient phone number');
          return;
        }
      } else {
        // Collect active branch customer count
        const branchToUse = effectiveBranchId;
        try {
          const res = await api.get(`/secure/api/v1/orders/branch/${branchToUse}/active`);
          const orders = Array.isArray(res.data) ? res.data : [];
          const phones = new Set(orders.map((o) => o.customerPhone).filter(Boolean));
          recipientCount = Math.max(phones.size, 1);
        } catch {
          recipientCount = 1;
        }
      }

      // ponytail: no backend broadcast endpoint exists yet; do not pretend the message was sent.
      toast.error('Customer broadcast is not available yet', { duration: 4000 });
      setIsBroadcastOpen(false);
    } catch (err) {
      console.error('Failed to send broadcast:', err);
      toast.error('Failed to dispatch broadcast');
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  // 5. Export Report -> Fetch branch orders and generate CSV download
  const handleExportReport = async () => {
    try {
      setLoadingAction('export');
      const branchToUse = effectiveBranchId;
      if (!branchToUse) return;

      const response = await api.get(`/secure/api/v1/orders/branch/${branchToUse}`);
      const orders = Array.isArray(response.data) ? response.data : [];

      if (orders.length === 0) {
        toast('No orders recorded yet to export', { icon: 'ℹ️' });
        return;
      }

      // Format CSV rows
      const headers = [
        'Order ID',
        'Date & Time',
        'Table Number',
        'Customer Name',
        'Customer Phone',
        'Status',
        'Total Items',
        'Items Summary',
        'Total Amount (INR)',
      ];

      const rows = orders.map((o) => {
        const dateStr = o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '';
        const itemsSummary = (o.items || [])
          .map((i) => `${i.foodName || 'Item'} x${i.quantity || 1}`)
          .join('; ');
        const totalItems = (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);

        return [
          `"${o.orderId || ''}"`,
          `"${dateStr}"`,
          `"${o.tableNumber || 'N/A'}"`,
          `"${(o.customerName || 'Walk-in').replace(/"/g, '""')}"`,
          `"${o.customerPhone || 'N/A'}"`,
          `"${o.status || 'PENDING'}"`,
          `"${totalItems}"`,
          `"${itemsSummary.replace(/"/g, '""')}"`,
          `"${o.totalAmount || 0}"`,
        ].join(',');
      });

      const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      const today = new Date().toISOString().split('T')[0];
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `RestroHub-Orders-Report-${today}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${orders.length} orders to CSV report!`, { icon: '📊' });
    } catch (err) {
      console.error('Failed to export report:', err);
      toast.error('Failed to generate orders report');
    } finally {
      setLoadingAction(null);
    }
  };

  // ------------------------------------
  // ACTIONS CONFIG
  // ------------------------------------
  const actions = [
    {
      id: 'new-order',
      label: 'New order',
      icon: Plus,
      onClick: handleNewOrder,
      primary: true,
    },
    {
      id: 'mark-ready',
      label: 'Mark all ready',
      icon: CheckCheck,
      onClick: handleMarkAllReady,
    },
    {
      id: 'menu-editor',
      label: 'Menu editor',
      icon: Edit3,
      onClick: handleMenuEditor,
    },
    {
      id: 'whatsapp',
      label: 'Send broadcast',
      icon: Send,
      onClick: handleOpenBroadcast,
    },
    {
      id: 'export',
      label: 'Export report',
      icon: Download,
      onClick: handleExportReport,
    },
  ];

  // ------------------------------------
  // RENDER
  // ------------------------------------
  return (
    <>
      <div className="bento-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-fg">Quick actions</h2>
          <span className="text-xs text-fg-3">Frequent operations</span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {actions.map((action) => (
            <ActionButton key={action.id} {...action} loading={loadingAction === action.id} />
          ))}
        </div>
      </div>

      {/* ============================================ */}
      {/* SEND BROADCAST MODAL                         */}
      {/* ============================================ */}
      {isBroadcastOpen && (
        <div className="fixed inset-0 z-50 !m-0 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-lg rounded-2xl p-6 shadow-pop border bg-raised border-line text-fg animate-fade-up">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ok-bg text-ok">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Send WhatsApp Broadcast</h3>
                  <p className="text-xs text-fg-3">
                    Reach out to dining customers with deals and updates
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBroadcastOpen(false)}
                className="rounded-lg p-1.5 text-fg-3 hover:bg-surface-2 hover:text-fg btn-press"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSendBroadcast} className="mt-4 space-y-4">
              {/* Audience Selector */}
              <div>
                <label className="block text-xs font-medium text-fg-3">Target Audience</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetAudience('active')}
                    className={`rounded-xl border py-2.5 px-3 text-xs font-semibold text-center btn-press ${
                      targetAudience === 'active'
                        ? 'border-ok bg-ok-bg text-ok'
                        : 'border-line bg-transparent text-fg-2 hover:bg-surface-2'
                    }`}
                  >
                    Active Dining Guests
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetAudience('custom')}
                    className={`rounded-xl border py-2.5 px-3 text-xs font-semibold text-center btn-press ${
                      targetAudience === 'custom'
                        ? 'border-ok bg-ok-bg text-ok'
                        : 'border-line bg-transparent text-fg-2 hover:bg-surface-2'
                    }`}
                  >
                    Specific Phone Number
                  </button>
                </div>
              </div>

              {/* Specific Phone Input */}
              {targetAudience === 'custom' && (
                <div>
                  <label className="block text-xs font-semibold mb-1 text-fg-2">
                    Phone Number (e.g. +91 9876543210)
                  </label>
                  <input
                    type="tel"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                    placeholder="Enter phone with country code"
                    className="w-full rounded-xl border border-line-strong bg-transparent px-3.5 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              )}

              {/* Message Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-fg-2">Broadcast Message</label>
                  <span className="text-[11px] text-fg-3">
                    {broadcastMessage.length} characters
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Type announcement message..."
                  className="w-full rounded-xl border border-line-strong bg-transparent p-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              {/* Quick Template Presets */}
              <div>
                <p className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-warn" />
                  Quick Templates
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setBroadcastMessage(
                        '🎉 Special 20% discount on all Desserts and Beverages today! Ask your server for details.'
                      )
                    }
                    className="rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg-2 hover:bg-line btn-press"
                  >
                    20% Discount
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBroadcastMessage(
                        "👨‍🍳 Chef's Special Weekend Menu is now live! Try our signature sizzlers and mocktails."
                      )
                    }
                    className="rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg-2 hover:bg-line btn-press"
                  >
                    Chef's Special
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBroadcastMessage(
                        "⭐ Thank you for dining with RestroHub! We'd love your feedback: please rate your meal with your server."
                      )
                    }
                    className="rounded-lg bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg-2 hover:bg-line btn-press"
                  >
                    Dining Feedback
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
                <button
                  type="button"
                  onClick={() => setIsBroadcastOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-fg-2 hover:bg-surface-2 btn-press"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingBroadcast}
                  className="flex items-center gap-2 rounded-xl bg-accent hover:bg-accent-hover px-5 py-2.5 text-sm font-semibold text-on-accent btn-press disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSendingBroadcast ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Broadcast
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default QuickActions;

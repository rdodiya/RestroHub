import React, { useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import {
  Search,
  Filter,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@services/common/api';

const PAYMENT_STATUSES = ['UNPAID', 'LINK_SENT', 'VERIFIED_BY_STAFF'];
const ORDER_SOURCES = ['TABLE_QR', 'COUNTER_QR', 'STAFF'];

const OrderHistoryModal = ({ isOpen, onClose, branchId }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    status: '',
    phone: '',
    paymentStatus: '',
    tableNumber: '',
    orderSource: '',
  });

  const fetchHistory = async (pageNumber = 0) => {
    if (!branchId) return;

    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('branchId', branchId);
      params.append('page', pageNumber);
      params.append('size', 10);
      params.append('sort', 'createdAt,desc');

      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.status) params.append('status', filters.status);
      if (filters.phone) params.append('phone', filters.phone);
      if (filters.paymentStatus) params.append('paymentStatus', filters.paymentStatus);
      if (filters.tableNumber !== '') params.append('tableNumber', filters.tableNumber);
      if (filters.orderSource) params.append('orderSource', filters.orderSource);

      const response = await api.get(`/secure/api/v1/orders/history?${params.toString()}`);

      const data = response.data;
      setOrders(data.content || []);
      setTotalPages(data.totalPages || 1);
      setPage(data.number || 0);
    } catch (err) {
      console.error('Failed to fetch order history:', err);
      toast.error('Failed to fetch order history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHistory(0);
    }
  }, [isOpen, branchId]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = () => {
    fetchHistory(0);
  };

  const handleClearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      status: '',
      phone: '',
      paymentStatus: '',
      tableNumber: '',
      orderSource: '',
    });
    // fetchHistory logic inside useEffect will run if we add dependencies,
    // but better to explicitly call it to avoid multiple triggers
    setTimeout(() => fetchHistory(0), 0);
  };

  const statusColors = {
    PENDING: 'bg-st-pending-bg text-st-pending',
    CONFIRMED: 'bg-st-confirmed-bg text-st-confirmed',
    PREPARING: 'bg-st-preparing-bg text-st-preparing',
    READY: 'bg-st-ready-bg text-st-ready',
    SERVED: 'bg-st-served-bg text-st-served',
    BILLED: 'bg-st-billed-bg text-st-billed',
    COMPLETED: 'bg-st-completed-bg text-st-completed',
    CANCELLED: 'bg-st-cancelled-bg text-st-cancelled',
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="app-ui font-ui relative z-50 text-fg" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-scrim/60" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-5xl transform overflow-hidden rounded-2xl bg-raised text-left align-middle shadow-pop flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-line px-6 py-4 bg-surface">
                  <div>
                    <Dialog.Title
                      as="h3"
                      className="text-lg font-bold text-fg flex items-center gap-2"
                    >
                      Order History
                    </Dialog.Title>
                    <p className="text-sm text-fg-3 mt-1">
                      View and filter historical orders for this branch.
                    </p>
                  </div>
                  <button
                    onClick={onClose}
                    className="rounded-lg p-2 text-fg-3 hover:bg-surface-2 hover:text-fg-2 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Filters */}
                <div className="px-6 py-4 border-b border-line bg-raised grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Start Date</label>
                    <input
                      type="date"
                      name="startDate"
                      value={filters.startDate}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">End Date</label>
                    <input
                      type="date"
                      name="endDate"
                      value={filters.endDate}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Status</label>
                    <select
                      name="status"
                      value={filters.status}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    >
                      <option value="">All Statuses</option>
                      {Object.keys(statusColors).map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Phone</label>
                    <input
                      type="text"
                      name="phone"
                      placeholder="Customer phone"
                      value={filters.phone}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Payment</label>
                    <select
                      name="paymentStatus"
                      value={filters.paymentStatus}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    >
                      <option value="">All</option>
                      {PAYMENT_STATUSES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Table</label>
                    <input
                      type="number"
                      min="0"
                      name="tableNumber"
                      placeholder="0 = Counter"
                      value={filters.tableNumber}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-fg-2 mb-1">Source</label>
                    <select
                      name="orderSource"
                      value={filters.orderSource}
                      onChange={handleFilterChange}
                      className="w-full rounded-md border border-line-strong px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/20"
                    >
                      <option value="">All</option>
                      {ORDER_SOURCES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleApplyFilters}
                      className="flex-1 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover btn-press"
                    >
                      Apply
                    </button>
                    <button
                      onClick={handleClearFilters}
                      className="flex-1 rounded-md border border-line-strong bg-raised px-3 py-2 text-sm font-semibold text-fg-2 hover:bg-surface-2 btn-press"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto bg-surface p-6">
                  {loading ? (
                    <div className="flex h-32 items-center justify-center">
                      <RefreshCw className="h-6 w-6 animate-spin text-accent-ink" />
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="flex h-32 items-center justify-center flex-col text-fg-3">
                      <Search className="h-8 w-8 mb-2 opacity-50" />
                      <p>No orders found for the given criteria.</p>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-line bg-raised shadow-sm">
                      <table className="min-w-full divide-y divide-line text-sm text-left">
                        <thead className="bg-surface text-fg-3 font-medium">
                          <tr>
                            <th className="px-6 py-3">Order</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Customer</th>
                            <th className="px-6 py-3">Table</th>
                            <th className="px-6 py-3">Source</th>
                            <th className="px-6 py-3">Payment</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {orders.map((order) => (
                            <tr key={order.orderId} className="hover:bg-surface-2">
                              <td className="px-6 py-4 font-medium text-fg">
                                {order.reference || `#${order.orderId}`}
                              </td>
                              <td className="px-6 py-4 text-fg-3 whitespace-nowrap">
                                {new Date(order.createdAt).toLocaleString(undefined, {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-fg">{order.customerName}</div>
                                <div className="text-xs text-fg-3">{order.customerPhone}</div>
                              </td>
                              <td className="px-6 py-4 text-fg-2">
                                {order.tableNumber === 0 ? 'Counter' : `Table ${order.tableNumber}`}
                              </td>
                              <td className="px-6 py-4 text-fg-2">{order.orderSource || '-'}</td>
                              <td className="px-6 py-4 text-fg-2">{order.paymentStatus || '-'}</td>
                              <td className="px-6 py-4">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusColors[order.status] || 'bg-surface-2 text-fg'}`}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-semibold text-fg">
                                ₹{Number(order.totalAmount).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-line px-6 py-3 bg-raised">
                  <span className="text-sm text-fg-2">
                    Page <span className="font-medium">{page + 1}</span> of{' '}
                    <span className="font-medium">{Math.max(1, totalPages)}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fetchHistory(page - 1)}
                      disabled={page === 0 || loading}
                      className="rounded p-1 text-fg-3 hover:bg-surface-2 disabled:opacity-50 border border-line"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => fetchHistory(page + 1)}
                      disabled={page >= totalPages - 1 || loading}
                      className="rounded p-1 text-fg-3 hover:bg-surface-2 disabled:opacity-50 border border-line"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default OrderHistoryModal;

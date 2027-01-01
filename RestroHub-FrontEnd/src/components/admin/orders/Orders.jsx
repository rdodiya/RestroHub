import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  Minus,
  Trash2,
  Search,
  X,
  ShoppingBag,
  Utensils,
  User,
  Phone,
  CheckCircle2,
  Table2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

import OrdersHeader from './orderComponents/OrdersHeader';
import OrderFilters from './orderComponents/OrderFilters';
import StatusLegend from './orderComponents/StatusLegend';
import OrdersGrid from './orderComponents/OrdersGrid';
import OrderHistoryModal from './OrderHistoryModal';
import { useBranch } from '@context/BranchContext';
import useOrderStream from '@hooks/useOrderStream';
import api, { getApiErrorMessage } from '@services/common/api';

const initialOrderState = {
  branchId: null,
  tableId: '',
  tableNumber: '',
  customerName: '',
  customerPhone: '',
  specialInstructions: '',
  selectedItems: [],
};

// Safe helper to extract arrays from paginated or wrapped responses
const extractList = (resData) => {
  if (!resData) return [];
  if (Array.isArray(resData)) return resData;
  if (Array.isArray(resData.content)) return resData.content;
  if (Array.isArray(resData.data?.content)) return resData.data.content;
  if (Array.isArray(resData.data)) return resData.data;
  if (Array.isArray(resData.categories)) return resData.categories;
  return [];
};

const Orders = () => {
  const location = useLocation();
  const { effectiveBranchId } = useBranch();
  const branchToUse = effectiveBranchId;
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  useOrderStream(() => setRefreshKey((k) => k + 1));

  // Controls whether the Create Order modal/drawer is open
  const [showCreateOrder, setShowCreateOrder] = useState(() =>
    Boolean(location.state?.openCreateOrder)
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Form State
  const [newOrder, setNewOrder] = useState(initialOrderState);

  // Data for creation
  const [tables, setTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Fetch branch details
  const fetchBranchId = useCallback(async () => {
    try {
      const res = await api.get('/secure/api/v1/users/fetchRestaurantId');
      const data = res.data || {};
      const branchId =
        data.branchId ||
        data.restaurantId ||
        data.data?.branchId ||
        data.data?.restaurantId ||
        null;

      if (branchId) {
        setNewOrder((prev) => ({
          ...prev,
          branchId,
        }));
        fetchTables(branchId);
      }
    } catch (err) {
      console.error('Failed to fetch branch ID:', err);
    }
  }, []);

  const fetchTables = async (branchId) => {
    if (!branchId) return;
    try {
      setLoadingTables(true);
      const res = await api.get(`/secure/api/v1/branches/${branchId}/tables`);
      setTables(extractList(res.data));
    } catch (err) {
      console.error('Failed to load tables:', err);
      setTables([]);
    } finally {
      setLoadingTables(false);
    }
  };

  const fetchMenuFoods = useCallback(async () => {
    try {
      setLoadingFoods(true);
      const [foodsRes, catsRes] = await Promise.allSettled([
        api.get('/secure/api/v1/foods', { params: { page: 0, size: 200 } }),
        api.get('/secure/api/v1/categories/getallcategories', { params: { page: 0, size: 100 } }),
      ]);

      if (foodsRes.status === 'fulfilled') {
        setFoods(extractList(foodsRes.value.data));
      }

      if (catsRes.status === 'fulfilled') {
        setCategories(extractList(catsRes.value.data));
      }
    } catch (err) {
      console.error('Failed to load menu items for order creation:', err);
    } finally {
      setLoadingFoods(false);
    }
  }, []);

  useEffect(() => {
    fetchBranchId();
    fetchMenuFoods();
  }, [fetchBranchId, fetchMenuFoods]);

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'PENDING', label: 'Pending' },
    { id: 'PREPARING', label: 'Preparing' },
    { id: 'READY', label: 'Ready' },
    { id: 'BILLED', label: 'Billed' },
    { id: 'CANCELLED', label: 'Cancelled' },
  ];

  // Filtered food list based on category and search
  const filteredFoods = useMemo(() => {
    let result = Array.isArray(foods) ? foods : [];

    if (selectedCategory !== 'all') {
      result = result.filter((item) => {
        const itemCat = String(item.categoryName || item.category || '').toLowerCase();
        return itemCat === String(selectedCategory).toLowerCase();
      });
    }

    if (foodSearch.trim()) {
      const q = foodSearch.toLowerCase();
      result = result.filter(
        (item) =>
          item.name?.toLowerCase().includes(q) ||
          item.foodName?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [foods, selectedCategory, foodSearch]);

  // Cart operations
  const handleItemAdd = (food) => {
    const fId = food.foodId || food.id;
    const fName = food.name || food.foodName || 'Item';
    const fPrice = Number(food.price) || 0;

    setNewOrder((prev) => {
      const existingIndex = prev.selectedItems.findIndex((item) => item.foodId === fId);

      if (existingIndex > -1) {
        const updated = [...prev.selectedItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return { ...prev, selectedItems: updated };
      }

      return {
        ...prev,
        selectedItems: [
          ...prev.selectedItems,
          {
            foodId: fId,
            foodName: fName,
            price: fPrice,
            quantity: 1,
            specialRequest: '',
          },
        ],
      };
    });
  };

  const handleQuantityChange = (foodId, delta) => {
    setNewOrder((prev) => {
      const updated = prev.selectedItems
        .map((item) => {
          if (item.foodId === foodId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean);

      return { ...prev, selectedItems: updated };
    });
  };

  const handleSpecialRequestChange = (foodId, note) => {
    setNewOrder((prev) => ({
      ...prev,
      selectedItems: prev.selectedItems.map((item) =>
        item.foodId === foodId ? { ...item, specialRequest: note } : item
      ),
    }));
  };

  const handleItemRemove = (foodId) => {
    setNewOrder((prev) => ({
      ...prev,
      selectedItems: prev.selectedItems.filter((item) => item.foodId !== foodId),
    }));
  };

  const handleCancel = () => {
    setNewOrder((prev) => ({
      ...initialOrderState,
      branchId: prev.branchId,
    }));
    setShowCreateOrder(false);
    setErrorMessage('');
  };

  const totalItemsCount = newOrder.selectedItems.reduce((acc, item) => acc + item.quantity, 0);

  const totalAmount = newOrder.selectedItems.reduce(
    (acc, item) => acc + (item.price || 0) * item.quantity,
    0
  );

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const resolvedTableId =
      newOrder.tableId || (newOrder.tableNumber ? Number(newOrder.tableNumber) : null);

    if (!newOrder.branchId) {
      setErrorMessage('Branch information is missing. Please refresh.');
      return;
    }

    if (!resolvedTableId) {
      setErrorMessage('Please select or specify a Table for this order.');
      return;
    }

    if (!newOrder.customerName?.trim()) {
      setErrorMessage('Please enter Customer Name.');
      return;
    }

    if (newOrder.selectedItems.length === 0) {
      setErrorMessage('Please add at least one menu item to the order.');
      return;
    }

    try {
      setIsSubmitting(true);

      const requestPayload = {
        branchId: Number(newOrder.branchId),
        tableId: Number(resolvedTableId),
        customerName: newOrder.customerName.trim(),
        customerPhone: newOrder.customerPhone?.trim() || null,
        specialInstructions: newOrder.specialInstructions?.trim() || null,
        items: newOrder.selectedItems.map((item) => ({
          foodId: Number(item.foodId),
          quantity: Number(item.quantity) || 1,
          specialRequest: item.specialRequest?.trim() || '',
        })),
      };

      const response = await api.post('/secure/api/v1/orders', requestPayload);
      const createdOrder = response.data?.data || response.data;

      // Update local grid & trigger refresh
      setOrders((prev) => [createdOrder, ...prev]);
      setRefreshKey((k) => k + 1);

      // Reset form
      setNewOrder((prev) => ({
        ...initialOrderState,
        branchId: prev.branchId,
      }));

      setShowCreateOrder(false);
      setSuccessMessage('Order created successfully!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to create order:', err.response?.data || err);
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Title, Search & Create Order Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <OrdersHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        </div>
        {!showCreateOrder && (
          <div className="flex gap-2">
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-raised border border-line-strong px-4 py-2.5 text-sm font-semibold text-fg-2 shadow-sm hover:bg-surface-2 btn-press"
            >
              <RefreshCw className="h-4 w-4" />
              Order History
            </button>
            <button
              onClick={() => {
                setShowCreateOrder(true);
                setErrorMessage('');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent shadow-sm hover:bg-accent-hover btn-press"
            >
              <Plus className="h-4 w-4" />
              Create New Order
            </button>
          </div>
        )}
      </div>

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-ok/30 bg-ok-bg px-4 py-3 text-sm text-ok">
          <CheckCircle2 className="h-5 w-5 text-ok shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* CREATE ORDER SECTION (PANEL / DRAWER)                       */}
      {/* ============================================================ */}
      {showCreateOrder && (
        <div className="overflow-hidden rounded-2xl border border-line bg-raised shadow-md transition-colors">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line bg-surface px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-on-accent shadow-sm">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-fg">Create New POS Order</h3>
                <p className="text-xs text-fg-3">
                  Select table, pick items from menu, and send directly to kitchen (KDS)
                </p>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="rounded-lg p-1.5 text-fg-3 hover:bg-surface-2 hover:text-fg-2 transition-colors"
              title="Close form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Content Grid */}
          <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
            {/* ── LEFT COLUMN: Menu Catalog (7 Cols) ────────────────── */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-fg">
                  <Utensils className="h-4 w-4 text-accent-ink" />
                  Menu Items Catalog
                </h4>
                <span className="text-xs font-medium text-fg-3">
                  {filteredFoods.length} items available
                </span>
              </div>

              {/* Search & Category Filter */}
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-fg-3" />
                  <input
                    type="text"
                    value={foodSearch}
                    onChange={(e) => setFoodSearch(e.target.value)}
                    placeholder="Search menu items..."
                    className="w-full rounded-xl border border-line bg-raised py-2 pl-9 pr-3 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                  {foodSearch && (
                    <button
                      onClick={() => setFoodSearch('')}
                      className="absolute right-2.5 top-2.5 text-xs text-fg-3 hover:text-fg-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap btn-press ${
                    selectedCategory === 'all'
                      ? 'bg-accent text-on-accent'
                      : 'bg-surface-2 text-fg-2 hover:bg-line'
                  }`}
                >
                  All Items
                </button>
                {Array.isArray(categories) &&
                  categories.map((cat) => {
                    const catName =
                      cat?.name || cat?.categoryName || (typeof cat === 'string' ? cat : '');
                    if (!catName) return null;
                    const isSelected =
                      String(selectedCategory).toLowerCase() === String(catName).toLowerCase();
                    return (
                      <button
                        key={cat?.categoryId || cat?.id || catName}
                        type="button"
                        onClick={() => setSelectedCategory(catName)}
                        className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap btn-press ${
                          isSelected
                            ? 'bg-accent text-on-accent'
                            : 'bg-surface-2 text-fg-2 hover:bg-line'
                        }`}
                      >
                        {catName}
                      </button>
                    );
                  })}
              </div>

              {/* Food Items Grid */}
              <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
                {loadingFoods ? (
                  <div className="flex flex-col items-center justify-center py-12 text-fg-3">
                    <RefreshCw className="h-6 w-6 animate-spin text-accent-ink mb-2" />
                    <p className="text-xs">Loading menu items...</p>
                  </div>
                ) : filteredFoods.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line py-10 text-center text-fg-3">
                    <Utensils className="mx-auto h-8 w-8 text-fg-3/70 mb-2" />
                    <p className="text-sm font-medium">No items found</p>
                    <p className="text-xs text-fg-3">Try changing search query or category</p>
                  </div>
                ) : (
                  filteredFoods.map((food) => {
                    const fId = food.foodId || food.id;
                    const fName = food.name || food.foodName || 'Food Item';
                    const fPrice = Number(food.price) || 0;
                    const inCart = newOrder.selectedItems.find((i) => i.foodId === fId);

                    return (
                      <div
                        key={fId}
                        className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                          inCart
                            ? 'border-accent-line bg-accent-soft/60'
                            : 'border-line bg-raised hover:border-line-strong hover:shadow-xs'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-3">
                          <div className="flex items-center gap-2">
                            {food.isVeg !== undefined && (
                              <span
                                className={`h-2 w-2 rounded-full shrink-0 ${
                                  food.isVeg ? 'bg-veg' : 'bg-nonveg'
                                }`}
                                title={food.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                              />
                            )}
                            <p className="text-xs sm:text-sm font-semibold text-fg truncate">
                              {fName}
                            </p>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-fg-3">
                            <span className="font-bold text-fg">₹{fPrice.toFixed(2)}</span>
                            {food.categoryName && (
                              <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] text-fg-2">
                                {food.categoryName}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Add / Quantity Control */}
                        {inCart ? (
                          <div className="flex items-center gap-2 bg-raised rounded-lg border border-accent-line p-1 shadow-xs">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(fId, -1)}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-fg-2 hover:bg-surface-2"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold text-accent-ink">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(fId, 1)}
                              className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-on-accent hover:bg-accent-hover"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleItemAdd(food)}
                            className="inline-flex items-center gap-1 rounded-lg border border-accent-line bg-accent-soft px-2.5 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover hover:text-on-accent transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* ── RIGHT COLUMN: Customer, Table & Cart (5 Cols) ─────── */}
            <div className="flex flex-col justify-between space-y-4 rounded-xl border border-line bg-surface p-4 sm:p-5 lg:col-span-5">
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-fg border-b border-line/80 pb-2">
                  <Table2 className="h-4 w-4 text-accent-ink" />
                  Order & Customer Details
                </h4>

                {/* Table Selection */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-fg-2">
                    Table Number <span className="text-danger">*</span>
                  </label>
                  {Array.isArray(tables) && tables.length > 0 ? (
                    <select
                      value={newOrder.tableId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const selectedT = tables.find((t) => String(t.id || t.tableId) === val);
                        setNewOrder((prev) => ({
                          ...prev,
                          tableId: val,
                          tableNumber: selectedT
                            ? selectedT.tableNumber || selectedT.name || val
                            : val,
                        }));
                      }}
                      className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      required
                    >
                      <option value="">-- Select Table --</option>
                      {tables.map((t) => {
                        const tId = t.id || t.tableId;
                        const tNum = t.tableNumber || t.name || `Table ${tId}`;
                        const cap = t.capacity ? `(${t.capacity} seats)` : '';
                        return (
                          <option key={tId} value={tId}>
                            Table {tNum} {cap}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      type="number"
                      value={newOrder.tableNumber}
                      onChange={(e) =>
                        setNewOrder((prev) => ({
                          ...prev,
                          tableNumber: e.target.value,
                          tableId: e.target.value,
                        }))
                      }
                      placeholder="e.g. 1, 2, 3"
                      className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      required
                    />
                  )}
                </div>

                {/* Customer Name & Phone */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-fg-2">
                      Customer Name <span className="text-danger">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-fg-3" />
                      <input
                        type="text"
                        value={newOrder.customerName}
                        onChange={(e) =>
                          setNewOrder((prev) => ({
                            ...prev,
                            customerName: e.target.value,
                          }))
                        }
                        placeholder="John Doe"
                        className="w-full rounded-lg border border-line bg-raised py-2 pl-8 pr-2.5 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-fg-2">
                      Customer Phone
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-fg-3" />
                      <input
                        type="tel"
                        value={newOrder.customerPhone}
                        onChange={(e) =>
                          setNewOrder((prev) => ({
                            ...prev,
                            customerPhone: e.target.value,
                          }))
                        }
                        placeholder="9876543210"
                        className="w-full rounded-lg border border-line bg-raised py-2 pl-8 pr-2.5 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                      />
                    </div>
                  </div>
                </div>

                {/* Special Instructions */}
                <div>
                  <label className="mb-1 block text-xs font-medium text-fg-2">
                    Order Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={newOrder.specialInstructions}
                    onChange={(e) =>
                      setNewOrder((prev) => ({
                        ...prev,
                        specialInstructions: e.target.value,
                      }))
                    }
                    placeholder="e.g. Serve all items together, less spicy"
                    className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-xs sm:text-sm text-fg outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 resize-none"
                  />
                </div>

                {/* Selected Items List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-fg-2">
                    <span>Order Cart ({totalItemsCount} items)</span>
                    {newOrder.selectedItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setNewOrder((prev) => ({ ...prev, selectedItems: [] }))}
                        className="text-[11px] text-danger hover:underline"
                      >
                        Clear Cart
                      </button>
                    )}
                  </div>

                  <div className="max-h-[160px] overflow-y-auto space-y-2 pr-1">
                    {newOrder.selectedItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-line bg-raised py-6 text-center text-xs text-fg-3">
                        No items added to order yet.
                        <br />
                        Click "+ Add" on any item from the catalog.
                      </div>
                    ) : (
                      newOrder.selectedItems.map((item) => (
                        <div
                          key={item.foodId}
                          className="rounded-lg border border-line bg-raised p-2.5 text-xs shadow-2xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-fg">{item.foodName}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-fg">
                                ₹{((item.price || 0) * item.quantity).toFixed(2)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleItemRemove(item.foodId)}
                                className="text-fg-3 hover:text-danger p-0.5"
                                title="Remove item"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={item.specialRequest}
                              onChange={(e) =>
                                handleSpecialRequestChange(item.foodId, e.target.value)
                              }
                              placeholder="Add special request (e.g. extra cheese)"
                              className="flex-1 rounded border border-line bg-surface px-2 py-1 text-[11px] text-fg-2 outline-none focus:bg-raised focus:border-accent-line"
                            />
                            <div className="flex items-center gap-1 rounded border border-line bg-surface p-0.5">
                              <button
                                type="button"
                                onClick={() => handleQuantityChange(item.foodId, -1)}
                                className="flex h-5 w-5 items-center justify-center rounded text-fg-2 hover:bg-raised"
                              >
                                <Minus className="h-2.5 w-2.5" />
                              </button>
                              <span className="w-4 text-center font-bold text-fg text-xs">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQuantityChange(item.foodId, 1)}
                                className="flex h-5 w-5 items-center justify-center rounded text-fg-2 hover:bg-raised"
                              >
                                <Plus className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Total & Action Buttons */}
              <div className="space-y-3 pt-3 border-t border-line/80">
                {errorMessage && (
                  <div className="flex items-center gap-1.5 text-xs text-danger bg-danger-bg p-2 rounded-lg border border-danger-line">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-fg-2 font-medium">
                    Grand Total ({totalItemsCount} items)
                  </span>
                  <span className="text-base font-bold text-accent-ink">
                    ₹{totalAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl border border-line bg-raised py-2.5 text-xs sm:text-sm font-semibold text-fg-2 hover:bg-surface-2 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={
                      isSubmitting ||
                      newOrder.selectedItems.length === 0 ||
                      !newOrder.customerName ||
                      (!newOrder.tableId && !newOrder.tableNumber)
                    }
                    className="flex-2 rounded-xl bg-accent py-2.5 text-xs sm:text-sm font-semibold text-on-accent shadow-sm hover:bg-accent-hover transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Creating Order...
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        Place Order (₹{totalAmount.toFixed(2)})
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs & Status Legend */}
      <OrderFilters
        filters={filters}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        orders={orders}
      />

      <StatusLegend />

      {/* Orders Grid Display */}
      <OrdersGrid
        activeFilter={activeFilter}
        searchQuery={searchQuery}
        onOrdersChange={setOrders}
        refreshTrigger={refreshKey}
        branchId={branchToUse}
      />

      {/* History Modal */}
      <OrderHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        branchId={branchToUse}
      />
    </div>
  );
};

export default Orders;

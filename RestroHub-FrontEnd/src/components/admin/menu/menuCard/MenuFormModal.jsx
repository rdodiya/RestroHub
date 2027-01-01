// MenuCreation.jsx
import { useState, useEffect } from 'react';
import FieldHint from '@components/common/FieldHint';
import {
  X,
  Loader2,
  ChevronDown,
  Tag,
  UtensilsCrossed,
  MapPin,
  FileText,
  Type,
  Calendar,
  Clock,
  CalendarRange,
} from 'lucide-react';
import { Dialog } from '@headlessui/react';
import api, { getApiErrorMessage } from '@services/common/api';
import toast from 'react-hot-toast';
import { useBranch } from '@context/BranchContext';

const DAYS_OF_WEEK = [
  { id: 'MONDAY', label: 'Mon' },
  { id: 'TUESDAY', label: 'Tue' },
  { id: 'WEDNESDAY', label: 'Wed' },
  { id: 'THURSDAY', label: 'Thu' },
  { id: 'FRIDAY', label: 'Fri' },
  { id: 'SATURDAY', label: 'Sat' },
  { id: 'SUNDAY', label: 'Sun' },
];

const MenuCreation = ({ isOpen, onClose, editingMenu, allCategories, allBranches }) => {
  const { effectiveBranchId } = useBranch();
  const [categories, setCategories] = useState([]);
  const [branches, setBranches] = useState([]);
  const [formData, setFormData] = useState({
    menuName: '',
    menuDesc: '',
    categoryIds: [],
    branchId: '',
    isDeleted: false,
    startDate: '',
    endDate: '',
    selectedDays: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

  // ------------------------------------
  // Populate form when editing
  // ------------------------------------
  useEffect(() => {
    if (editingMenu) {
      const parsedDays = editingMenu.dayOfWeek
        ? editingMenu.dayOfWeek
            .split(',')
            .map((d) => d.trim().toUpperCase())
            .filter(Boolean)
        : [];

      setFormData({
        menuName: editingMenu.menuName || '',
        menuDesc: editingMenu.menuDesc || '',
        categoryIds: editingMenu.categories
          ? editingMenu.categories.map((cat) => cat.categoryId)
          : [],
        branchId: editingMenu.branch?.branchId?.toString() || '',
        isDeleted: editingMenu.isDeleted ?? false,
        startDate: editingMenu.startDate ? editingMenu.startDate.toString().split('T')[0] : '',
        endDate: editingMenu.endDate ? editingMenu.endDate.toString().split('T')[0] : '',
        selectedDays: parsedDays,
      });
    } else {
      setFormData({
        menuName: '',
        menuDesc: '',
        categoryIds: [],
        branchId: effectiveBranchId ? String(effectiveBranchId) : '',
        isDeleted: false,
        startDate: '',
        endDate: '',
        selectedDays: [],
      });
    }
    setError(null);
    setCategories(Array.isArray(allCategories) ? allCategories : []);
    setBranches(Array.isArray(allBranches) ? allBranches : []);
  }, [editingMenu, isOpen, allCategories, allBranches]);

  // Close dropdown when modal closes
  useEffect(() => {
    if (!isOpen) setIsCategoryDropdownOpen(false);
  }, [isOpen]);

  // ------------------------------------
  // Category toggle
  // ------------------------------------
  const handleCategoryToggle = (categoryId) => {
    setFormData((prev) => {
      const exists = prev.categoryIds.includes(categoryId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== categoryId)
          : [...prev.categoryIds, categoryId],
      };
    });
  };

  const removeCategory = (categoryId) => {
    setFormData((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.filter((id) => id !== categoryId),
    }));
  };

  const getCategoryName = (id) => {
    return categories.find((c) => c.categoryId === id)?.name || 'Unknown';
  };

  const handleDayToggle = (dayId) => {
    setFormData((prev) => {
      const exists = prev.selectedDays.includes(dayId);
      return {
        ...prev,
        selectedDays: exists
          ? prev.selectedDays.filter((d) => d !== dayId)
          : [...prev.selectedDays, dayId],
      };
    });
  };

  // ------------------------------------
  // Submit — matches MenuRequestDTO
  // ------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      // Build payload matching MenuRequestDTO exactly
      const payload = {
        menuName: formData.menuName,
        menuDesc: formData.menuDesc,
        branchId: formData.branchId ? Number(formData.branchId) : null,
        categoryIds: formData.categoryIds,
        isDeleted: formData.isDeleted,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        dayOfWeek: formData.selectedDays.length > 0 ? formData.selectedDays.join(',') : null,
      };

      if (editingMenu) {
        // PUT /secure/api/v1/menus/{menuId}
        await api.put(`/secure/api/v1/menus/${editingMenu.menuId}`, payload);
      } else {
        // POST /secure/api/v1/menus
        await api.post('/secure/api/v1/menus', payload);
      }

      onClose();
    } catch (err) {
      console.error('Failed to save menu:', err.response?.data || err);
      const message = getApiErrorMessage(err);
      toast.error(message);
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ------------------------------------
  // Render
  // ------------------------------------
  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-scrim/60" aria-hidden="true" />

      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="w-full max-w-3xl bg-raised rounded-3xl shadow-pop animate-fade-up border border-line
                               max-h-[92vh] overflow-hidden flex flex-col"
        >
          {/* ========== HEADER ========== */}
          <div
            className="bg-accent px-8 py-6
                                    flex items-center justify-between shrink-0"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-on-accent/15 rounded-xl flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5 text-on-accent" />
              </div>
              <div>
                <Dialog.Title className="text-xl font-bold text-on-accent">
                  {editingMenu ? 'Edit Menu' : 'Create New Menu'}
                </Dialog.Title>
                <p className="text-on-accent/80 text-sm mt-0.5">
                  {editingMenu
                    ? 'Update your menu details below'
                    : 'Fill in the details to create a new menu'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-on-accent/15 rounded-xl transition-colors"
            >
              <X className="w-5 h-5 text-on-accent" />
            </button>
          </div>

          {/* ========== FORM BODY (scrollable) ========== */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
            <div className="px-8 py-6 space-y-6">
              {/* Error Message */}
              {error && (
                <div
                  className="p-3 bg-danger-bg border border-danger-line rounded-xl
                                                text-sm text-danger flex items-center gap-2"
                >
                  <X className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              {/* ---- ROW 1: Name + Branch (side by side) ---- */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Menu Name → MenuRequestDTO.menuName */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="menu-name"
                    className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                  >
                    <Type className="w-4 h-4 text-accent" />
                    Menu Name
                    <span className="text-danger">*</span>
                    <FieldHint id="hint-menu-name" label="Menu name" text="2 to 100 characters" />
                  </label>
                  <input
                    id="menu-name"
                    type="text"
                    value={formData.menuName}
                    onChange={(e) => updateField('menuName', e.target.value)}
                    className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                                                   focus:ring-2 focus:ring-accent/20 focus:border-transparent
                                                   focus:bg-raised outline-none transition-colors text-fg
                                                   placeholder:text-fg-3"
                    placeholder="e.g. Lunch Special, Weekend Brunch"
                    required
                    minLength={2}
                    maxLength={100}
                    aria-describedby="hint-menu-name"
                  />
                </div>

                {/* Branch → MenuRequestDTO.branchId */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                    <MapPin className="w-4 h-4 text-ok" />
                    Branch
                  </label>
                  <div className="relative">
                    <select
                      value={formData.branchId}
                      onChange={(e) => updateField('branchId', e.target.value)}
                      className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                                                       focus:ring-2 focus:ring-accent/20 focus:border-transparent
                                                       focus:bg-raised outline-none transition-colors text-fg
                                                       appearance-none cursor-pointer"
                    >
                      <option value="">Select a branch (optional)</option>
                      {branches.map((branch) => (
                        <option key={branch.branchId} value={branch.branchId}>
                          {/* BranchResponseDTO has 'name' and nested 'address.city' */}
                          {branch.name}
                          {branch.address?.city ? ` — ${branch.address.city}` : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5
                                                                text-fg-3 pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* ---- ROW 2: Description → MenuRequestDTO.menuDesc ---- */}
              <div className="space-y-1.5">
                <label
                  htmlFor="menu-description"
                  className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                >
                  <FileText className="w-4 h-4 text-accent" />
                  Description
                  <FieldHint
                    id="hint-menu-description"
                    label="Description"
                    text="Up to 500 characters"
                  />
                </label>
                <textarea
                  id="menu-description"
                  value={formData.menuDesc}
                  onChange={(e) => updateField('menuDesc', e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                                               focus:ring-2 focus:ring-accent/20 focus:border-transparent
                                               focus:bg-raised outline-none transition-colors text-fg
                                               placeholder:text-fg-3 resize-none"
                  placeholder="Describe what this menu offers..."
                  maxLength={500}
                  aria-describedby="hint-menu-description"
                />
              </div>

              {/* ---- ROW 3: Categories → MenuRequestDTO.categoryIds ---- */}
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                  <Tag className="w-4 h-4 text-accent" />
                  Categories
                  {formData.categoryIds.length > 0 && (
                    <span
                      className="ml-1 px-2 py-0.5 bg-accent-soft text-accent-ink text-xs
                                                         font-bold rounded-full"
                    >
                      {formData.categoryIds.length}
                    </span>
                  )}
                </label>

                {/* Selected Categories Tags */}
                {formData.categoryIds.length > 0 && (
                  <div
                    className="flex flex-wrap gap-2 p-3 bg-accent-soft/60 border border-accent-line
                                                    rounded-xl"
                  >
                    {formData.categoryIds.map((id) => (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5
                                                           bg-raised border border-accent-line text-accent-ink text-sm
                                                           font-medium rounded-full 
                                                            group"
                      >
                        <Tag className="w-3 h-3" />
                        {getCategoryName(id)}
                        <button
                          type="button"
                          onClick={() => removeCategory(id)}
                          className="ml-1 p-0.5 hover:bg-danger-bg rounded-full transition-colors
                                                               group-hover:text-danger"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}

                    <button
                      type="button"
                      onClick={() => updateField('categoryIds', [])}
                      className="text-xs text-fg-3 hover:text-danger px-2 py-1
                                                       transition-colors self-center"
                    >
                      Clear all
                    </button>
                  </div>
                )}

                {/* Category Dropdown */}
                {categories.length === 0 ? (
                  <div
                    className="p-4 bg-surface border border-dashed border-line-strong
                                                    rounded-xl text-center"
                  >
                    <p className="text-sm text-fg-3 italic">
                      No categories available. Create one first.
                    </p>
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                      className="w-full flex items-center justify-between px-4 py-3
                                                       bg-surface border border-line rounded-xl
                                                       hover:bg-surface-2 transition-colors text-left"
                    >
                      <span className="text-sm text-fg-3">
                        {formData.categoryIds.length === 0
                          ? 'Click to select categories...'
                          : `${formData.categoryIds.length} categor${formData.categoryIds.length === 1 ? 'y' : 'ies'} selected`}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-fg-3 transition-transform duration-200
                                                            ${isCategoryDropdownOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isCategoryDropdownOpen && (
                      <div
                        className="absolute z-10 mt-2 w-full bg-raised border border-line
                                                            rounded-xl shadow-pop max-h-56 animate-fade-up overflow-y-auto"
                      >
                        {/* Select All / Clear */}
                        <div
                          className="sticky top-0 bg-raised border-b border-line px-4 py-2.5
                                                                flex items-center justify-between"
                        >
                          <span className="text-xs font-semibold text-fg-3 uppercase tracking-wider">
                            All Categories
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateField(
                                  'categoryIds',
                                  categories.map((c) => c.categoryId)
                                )
                              }
                              className="text-xs text-accent-ink hover:text-accent-ink
                                                                       font-medium transition-colors"
                            >
                              Select All
                            </button>
                            <span className="text-fg-3/70">|</span>
                            <button
                              type="button"
                              onClick={() => updateField('categoryIds', [])}
                              className="text-xs text-fg-3 hover:text-danger
                                                                       font-medium transition-colors"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        {/* Options */}
                        {categories.map((cat) => {
                          const isSelected = formData.categoryIds.includes(cat.categoryId);
                          return (
                            <button
                              key={cat.categoryId}
                              type="button"
                              onClick={() => handleCategoryToggle(cat.categoryId)}
                              className={`w-full flex items-center gap-3 px-4 py-3 text-left
                                                                        transition-colors border-b border-line last:border-0
                                                                        ${
                                                                          isSelected
                                                                            ? 'bg-accent-soft hover:bg-accent-line/40'
                                                                            : 'hover:bg-surface-2'
                                                                        }`}
                            >
                              <div
                                className={`w-5 h-5 rounded-md border-2 flex items-center
                                                                            justify-center shrink-0 transition-colors
                                                                            ${
                                                                              isSelected
                                                                                ? 'bg-accent border-accent'
                                                                                : 'border-line-strong bg-raised'
                                                                            }`}
                              >
                                {isSelected && (
                                  <svg
                                    className="w-3 h-3 text-on-accent"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={3}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                )}
                              </div>

                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <Tag
                                  className={`w-3.5 h-3.5 shrink-0
                                                                                ${isSelected ? 'text-accent-ink' : 'text-fg-3'}`}
                                />
                                <span
                                  className={`text-sm truncate
                                                                                  ${
                                                                                    isSelected
                                                                                      ? 'text-accent-ink font-semibold'
                                                                                      : 'text-fg-2'
                                                                                  }`}
                                >
                                  {cat.name}
                                </span>
                              </div>

                              {isSelected && (
                                <span className="text-xs text-accent font-medium shrink-0">
                                  Selected
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ---- ROW 4: Datewise & Day Schedule Assignment ---- */}
              <div className="p-5 bg-accent-soft/60 rounded-2xl border border-accent-line/80 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-accent text-on-accent flex items-center justify-center shadow-sm">
                      <CalendarRange className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-fg">Datewise Schedule & Recurrence</h4>
                      <p className="text-xs text-fg-3">
                        Assign specific dates or days of the week when this menu is active
                      </p>
                    </div>
                  </div>
                  {(formData.startDate || formData.endDate || formData.selectedDays.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        updateField('startDate', '');
                        updateField('endDate', '');
                        setFormData((prev) => ({ ...prev, selectedDays: [] }));
                      }}
                      className="text-xs font-semibold text-accent-ink hover:text-accent-ink bg-raised px-2.5 py-1 rounded-lg border border-accent-line transition-colors shadow-xs"
                    >
                      Reset to Everyday
                    </button>
                  )}
                </div>

                {/* Start Date & End Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-fg-2">
                      <Calendar className="w-3.5 h-3.5 text-accent" />
                      Active From (Start Date)
                    </label>
                    <input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => updateField('startDate', e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-raised border border-line rounded-xl text-sm text-fg focus:ring-2 focus:ring-accent/20 focus:border-transparent outline-none transition-colors"
                    />
                    <p className="text-[11px] text-fg-3">Leave blank for no start restriction</p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="menu-end-date"
                      className="flex items-center gap-1.5 text-xs font-semibold text-fg-2"
                    >
                      <Calendar className="w-3.5 h-3.5 text-accent" />
                      Active Until (End Date)
                      <FieldHint
                        id="hint-menu-end-date"
                        label="Active until"
                        text="Can't be earlier than the start date"
                      />
                    </label>
                    <input
                      id="menu-end-date"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => updateField('endDate', e.target.value)}
                      min={formData.startDate || undefined}
                      className="w-full px-3.5 py-2.5 bg-raised border border-line rounded-xl text-sm text-fg focus:ring-2 focus:ring-accent/20 focus:border-transparent outline-none transition-colors"
                      aria-describedby="hint-menu-end-date"
                    />
                    <p className="text-[11px] text-fg-3">Leave blank for continuous schedule</p>
                  </div>
                </div>

                {/* Days of Week Filter */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-fg-2">
                      <Clock className="w-3.5 h-3.5 text-accent" />
                      Active Days of Week
                    </label>
                    <span className="text-[11px] text-fg-3">
                      {formData.selectedDays.length === 0
                        ? 'Active all 7 days'
                        : `Active on ${formData.selectedDays.length} day(s)`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS_OF_WEEK.map((day) => {
                      const isSelected = formData.selectedDays.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => handleDayToggle(day.id)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${
                            isSelected
                              ? 'bg-accent text-on-accent border-accent shadow-sm'
                              : 'bg-raised text-fg-2 border-line hover:border-accent-line hover:bg-accent-soft'
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ---- ROW 5: Status Toggle → MenuRequestDTO.isDeleted ---- */}
              <div
                className="flex items-center justify-between p-4 bg-surface rounded-xl
                                            border border-line"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-fg-2">Menu Status</p>
                  <p className="text-xs text-fg-3 mt-0.5">Mark as deleted to hide this menu</p>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-4">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.isDeleted}
                    onClick={() => updateField('isDeleted', !formData.isDeleted)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer
                                                    rounded-full border-2 border-transparent
                                                    transition-colors duration-150 ease-ui
                                                    focus:outline-none focus-visible:ring-2
                                                    focus-visible:ring-offset-2 focus-visible:ring-offset-raised
                                                    ${
                                                      formData.isDeleted
                                                        ? 'bg-danger focus-visible:ring-accent'
                                                        : 'bg-ok focus-visible:ring-accent'
                                                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-6 w-6
                                                        rounded-full bg-raised shadow-sm ring-0
                                                        transition-transform duration-150 ease-ui
                                                        ${
                                                          formData.isDeleted
                                                            ? 'translate-x-5'
                                                            : 'translate-x-0'
                                                        }`}
                    />
                  </button>

                  <span
                    className={`inline-flex items-center justify-center w-[72px]
                                                      text-xs font-bold px-2.5 py-1 rounded-full
                                                      transition-colors duration-150
                                                      ${
                                                        formData.isDeleted
                                                          ? 'bg-danger-bg text-danger'
                                                          : 'bg-ok-bg text-ok'
                                                      }`}
                  >
                    {formData.isDeleted ? 'Deleted' : 'Active'}
                  </span>
                </div>
              </div>
            </div>

            {/* ========== FOOTER BUTTONS ========== */}
            <div
              className="sticky bottom-0 bg-raised border-t border-line px-8 py-5
                                        flex items-center justify-between"
            >
              <div className="hidden sm:flex items-center gap-2 text-xs text-fg-3">
                <div className="w-2 h-2 rounded-full bg-ok animate-pulse" />
                {editingMenu ? `Editing menu #${editingMenu.menuId}` : 'Creating new menu'}
              </div>

              <div className="flex gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 sm:flex-none px-6 py-2.5 border border-line rounded-xl
                                               hover:bg-surface-2 transition-colors font-medium text-fg-2
                                               disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-2.5
                                               bg-accent  text-on-accent rounded-xl
                                               hover:bg-accent-hover  transition-colors font-semibold
                                               disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingMenu ? 'Update Menu' : 'Create Menu'}
                </button>
              </div>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default MenuCreation;

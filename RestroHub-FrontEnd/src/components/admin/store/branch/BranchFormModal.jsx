import { useState, useEffect } from 'react';
import {
  X,
  Loader2,
  MapPin,
  Building2,
  FileText,
  MapPinned,
  Globe,
  Hash,
  Phone,
  Clock,
} from 'lucide-react';
import { Dialog } from '@headlessui/react';
import api from '@services/common/api';
import toast from 'react-hot-toast';
import FieldHint from '@components/common/FieldHint';

const BranchFormModal = ({ isOpen, onClose, editingBranch, restaurantId }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    // Address fields (nested in DTO)
    add1: '',
    add2: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',
    // Optional
    menuId: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // ========== POPULATE FORM ON EDIT ==========
  useEffect(() => {
    if (editingBranch) {
      setFormData({
        name: editingBranch.name || '',
        description: editingBranch.description || '',
        // Address from nested object
        add1: editingBranch.address?.add1 || '',
        add2: editingBranch.address?.add2 || '',
        city: editingBranch.address?.city || '',
        state: editingBranch.address?.state || '',
        country: editingBranch.address?.country || 'India',
        postalCode: editingBranch.address?.postalCode || '',
        // Menu
        menuId: editingBranch.menu?.menuId || '',
      });
    } else {
      // Reset form for new branch
      setFormData({
        name: '',
        description: '',
        add1: '',
        add2: '',
        city: '',
        state: '',
        country: 'India',
        postalCode: '',
        menuId: '',
      });
    }
    setError(null);
  }, [editingBranch, isOpen]);

  // ========== SUBMIT HANDLER ==========
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const errs = {};
    if (!formData.name.trim()) errs.name = 'Branch name is required';
    if (!formData.add1.trim()) errs.add1 = 'Address line 1 is required';
    if (!formData.city.trim()) errs.city = 'City is required';
    if (!formData.state.trim()) errs.state = 'State is required';
    if (!formData.postalCode.trim()) errs.postalCode = 'Postal code is required';

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setSubmitting(false);
      return;
    }

    try {
      // Build payload matching BranchRequestDTO
      const payload = {
        name: formData.name,
        description: formData.description,
        restaurantId: restaurantId,
        address: {
          add1: formData.add1,
          add2: formData.add2 || null,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          postalCode: formData.postalCode,
        },
        menuId: formData.menuId ? Number(formData.menuId) : null,
        isDelete: false,
      };

      if (editingBranch) {
        // UPDATE
        await api.put(`/secure/api/v1/branches/${editingBranch.branchId}`, payload);
      } else {
        // CREATE
        await api.post('/secure/api/v1/branches', payload);
      }

      onClose();
    } catch (err) {
      console.error('Save failed:', err);
      toast.error('Save failed');
      const message = err.response?.data?.message || 'Failed to save branch';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  // ========== UPDATE FIELD HELPER ==========
  const updateField = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }));

  // ========== RENDER ==========
  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-scrim/60" aria-hidden="true" />

      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="w-full max-w-2xl bg-raised rounded-3xl shadow-pop animate-fade-up border
                                 border-line max-h-[92vh] overflow-hidden flex flex-col"
        >
          {/* ========== GRADIENT HEADER ========== */}
          <div
            className="bg-accent px-6 py-5
                          flex items-center justify-between shrink-0"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-on-accent/15 rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-on-accent" />
              </div>
              <Dialog.Title className="text-xl font-bold text-on-accent">
                {editingBranch ? 'Edit Branch' : 'Add New Branch'}
              </Dialog.Title>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-on-accent/15 rounded-xl btn-press">
              <X className="w-5 h-5 text-on-accent" />
            </button>
          </div>

          {/* ========== FORM BODY (scrollable) ========== */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
            <div className="px-6 py-6 space-y-6">
              {/* Error Message */}
              {error && (
                <div className="p-3 bg-danger-bg border border-danger-line rounded-xl text-sm text-danger">
                  {error}
                </div>
              )}

              {/* ========== BASIC INFO SECTION ========== */}
              <div className="space-y-4">
                <h3
                  className="text-sm font-semibold text-fg-3 uppercase tracking-wider
                               flex items-center gap-2"
                >
                  <Building2 className="w-4 h-4" />
                  Basic Information
                </h3>

                {/* Branch Name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="branch-name"
                    className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                  >
                    <Building2 className="w-4 h-4 text-accent" />
                    Branch Name
                    <span className="text-danger">*</span>
                    <FieldHint
                      id="hint-branch-name"
                      label="Branch name"
                      text="2 to 100 characters"
                    />
                  </label>
                  <input
                    id="branch-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      updateField('name', e.target.value);
                      setFieldErrors((p) => ({ ...p, name: undefined }));
                    }}
                    className={`w-full px-4 py-3 bg-surface rounded-xl
                               focus:ring-2 focus:ring-accent/20 focus:border-accent
                               focus:bg-raised outline-none transition-colors text-fg
                               placeholder:text-fg-3 ${fieldErrors.name ? 'border-danger' : 'border-line'}`}
                    aria-required="true"
                    aria-invalid={fieldErrors.name ? 'true' : 'false'}
                    aria-describedby={['hint-branch-name', fieldErrors.name && 'err-branch-name']
                      .filter(Boolean)
                      .join(' ')}
                    placeholder="e.g., Main Branch, Downtown Outlet"
                    required
                    minLength={2}
                    maxLength={100}
                  />
                  {fieldErrors.name && (
                    <p id="err-branch-name" className="mt-1.5 text-xs text-danger">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="branch-description"
                    className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                  >
                    <FileText className="w-4 h-4 text-accent" />
                    Description
                    <FieldHint
                      id="hint-branch-description"
                      label="Description"
                      text="Up to 500 characters"
                    />
                  </label>
                  <textarea
                    id="branch-description"
                    aria-describedby="hint-branch-description"
                    value={formData.description}
                    onChange={(e) => updateField('description', e.target.value)}
                    className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                               focus:ring-2 focus:ring-accent/20 focus:border-accent
                               focus:bg-raised outline-none transition-colors text-fg
                               placeholder:text-fg-3 resize-none"
                    placeholder="Brief description of this branch..."
                    rows={2}
                    maxLength={500}
                  />
                </div>
              </div>

              {/* ========== ADDRESS SECTION ========== */}
              <div className="space-y-4">
                <h3
                  className="text-sm font-semibold text-fg-3 uppercase tracking-wider
                               flex items-center gap-2"
                >
                  <MapPinned className="w-4 h-4" />
                  Address Details
                </h3>

                {/* Address Line 1 */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="branch-add1"
                    className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                  >
                    <MapPin className="w-4 h-4 text-accent" />
                    Address Line 1<span className="text-danger">*</span>
                    <FieldHint
                      id="hint-branch-add1"
                      label="Address line 1"
                      text="Street and building, up to 255 characters"
                    />
                  </label>
                  <input
                    id="branch-add1"
                    type="text"
                    value={formData.add1}
                    onChange={(e) => {
                      updateField('add1', e.target.value);
                      setFieldErrors((p) => ({ ...p, add1: undefined }));
                    }}
                    className={`w-full px-4 py-3 bg-surface rounded-xl
                               focus:ring-2 focus:ring-accent/20 focus:border-accent
                               focus:bg-raised outline-none transition-colors text-fg
                               placeholder:text-fg-3 ${fieldErrors.add1 ? 'border-danger' : 'border-line'}`}
                    aria-required="true"
                    aria-invalid={fieldErrors.add1 ? 'true' : 'false'}
                    aria-describedby={['hint-branch-add1', fieldErrors.add1 && 'err-branch-add1']
                      .filter(Boolean)
                      .join(' ')}
                    placeholder="Street address, building number"
                    required
                    maxLength={255}
                  />
                  {fieldErrors.add1 && (
                    <p id="err-branch-add1" className="mt-1.5 text-xs text-danger">
                      {fieldErrors.add1}
                    </p>
                  )}
                </div>

                {/* Address Line 2 */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                    <MapPin className="w-4 h-4 text-accent" />
                    Address Line 2<span className="text-fg-3 text-xs font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.add2}
                    onChange={(e) => updateField('add2', e.target.value)}
                    className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                               focus:ring-2 focus:ring-accent/20 focus:border-accent
                               focus:bg-raised outline-none transition-colors text-fg
                               placeholder:text-fg-3"
                    placeholder="Apartment, suite, floor (optional)"
                    maxLength={255}
                  />
                </div>

                {/* City + State (side by side) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* City */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                      <Building2 className="w-4 h-4 text-accent" />
                      City
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => {
                        updateField('city', e.target.value);
                        setFieldErrors((p) => ({ ...p, city: undefined }));
                      }}
                      className={`w-full px-4 py-3 bg-surface rounded-xl
                                   focus:ring-2 focus:ring-accent/20 focus:border-accent
                                   focus:bg-raised outline-none transition-colors text-fg
                                   placeholder:text-fg-3 ${fieldErrors.city ? 'border-danger' : 'border-line'}`}
                      aria-required="true"
                      aria-invalid={fieldErrors.city ? 'true' : 'false'}
                      aria-describedby={fieldErrors.city ? 'err-branch-city' : undefined}
                      placeholder="e.g., Mumbai"
                      required
                      maxLength={100}
                    />
                    {fieldErrors.city && (
                      <p id="err-branch-city" className="mt-1.5 text-xs text-danger">
                        {fieldErrors.city}
                      </p>
                    )}
                  </div>

                  {/* State */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                      <MapPinned className="w-4 h-4 text-accent" />
                      State
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => {
                        updateField('state', e.target.value);
                        setFieldErrors((p) => ({ ...p, state: undefined }));
                      }}
                      className={`w-full px-4 py-3 bg-surface rounded-xl
                                   focus:ring-2 focus:ring-accent/20 focus:border-accent
                                   focus:bg-raised outline-none transition-colors text-fg
                                   placeholder:text-fg-3 ${fieldErrors.state ? 'border-danger' : 'border-line'}`}
                      aria-required="true"
                      aria-invalid={fieldErrors.state ? 'true' : 'false'}
                      aria-describedby={fieldErrors.state ? 'err-branch-state' : undefined}
                      placeholder="e.g., Maharashtra"
                      required
                      maxLength={100}
                    />
                    {fieldErrors.state && (
                      <p id="err-branch-state" className="mt-1.5 text-xs text-danger">
                        {fieldErrors.state}
                      </p>
                    )}
                  </div>
                </div>

                {/* Postal Code + Country (side by side) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Postal Code */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="branch-postal"
                      className="flex items-center gap-2 text-sm font-semibold text-fg-2"
                    >
                      <Hash className="w-4 h-4 text-accent" />
                      Postal Code
                      <span className="text-danger">*</span>
                      <FieldHint
                        id="hint-branch-postal"
                        label="Postal code"
                        text="Up to 20 characters"
                      />
                    </label>
                    <input
                      id="branch-postal"
                      type="text"
                      value={formData.postalCode}
                      onChange={(e) => {
                        updateField('postalCode', e.target.value);
                        setFieldErrors((p) => ({ ...p, postalCode: undefined }));
                      }}
                      className={`w-full px-4 py-3 bg-surface rounded-xl
                                   focus:ring-2 focus:ring-accent/20 focus:border-accent
                                   focus:bg-raised outline-none transition-colors text-fg
                                   placeholder:text-fg-3 ${fieldErrors.postalCode ? 'border-danger' : 'border-line'}`}
                      aria-required="true"
                      aria-invalid={fieldErrors.postalCode ? 'true' : 'false'}
                      aria-describedby={[
                        'hint-branch-postal',
                        fieldErrors.postalCode && 'err-branch-postal',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      placeholder="e.g., 400001"
                      required
                      maxLength={20}
                    />
                    {fieldErrors.postalCode && (
                      <p id="err-branch-postal" className="mt-1.5 text-xs text-danger">
                        {fieldErrors.postalCode}
                      </p>
                    )}
                  </div>

                  {/* Country */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-sm font-semibold text-fg-2">
                      <Globe className="w-4 h-4 text-accent" />
                      Country
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.country}
                      onChange={(e) => updateField('country', e.target.value)}
                      className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                                 focus:ring-2 focus:ring-accent/20 focus:border-accent
                                 focus:bg-raised outline-none transition-colors text-fg
                                 placeholder:text-fg-3"
                      placeholder="e.g., India"
                      required
                      maxLength={100}
                    />
                  </div>
                </div>
              </div>

              {/* ========== ADDRESS PREVIEW ========== */}
              {(formData.add1 || formData.city) && (
                <div
                  className="p-4 bg-accent-soft rounded-xl
                                border border-accent-line"
                >
                  <p
                    className="text-xs font-semibold text-accent-ink uppercase tracking-wider mb-2
                                flex items-center gap-1.5"
                  >
                    <MapPin className="w-3 h-3" />
                    Address Preview
                  </p>
                  <p className="text-sm text-fg-2">
                    {[
                      formData.add1,
                      formData.add2,
                      formData.city,
                      formData.state,
                      formData.postalCode,
                      formData.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              )}
            </div>

            {/* ========== FOOTER BUTTONS ========== */}
            <div
              className="bg-surface border-t border-line px-6 py-4
                            flex items-center justify-between"
            >
              {/* Left side hint */}
              <div className="hidden sm:flex items-center gap-2 text-xs text-fg-3">
                <div className="w-2 h-2 rounded-full bg-accent" />
                {editingBranch
                  ? `Editing branch #${editingBranch.branchId}`
                  : 'Creating new branch'}
              </div>

              {/* Buttons */}
              <div className="flex gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 sm:flex-none px-5 py-2.5 border border-line rounded-xl
                             bg-raised hover:bg-surface-2 btn-press font-medium text-fg-2
                             disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2
                             px-6 py-2.5 bg-accent
                             text-on-accent rounded-xl hover:bg-accent-hover
                             btn-press font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingBranch ? 'Update Branch' : 'Add Branch'}
                </button>
              </div>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default BranchFormModal;

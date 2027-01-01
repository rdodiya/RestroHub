import { useEffect, useState } from 'react';
import { X, Loader2, LayoutGrid } from 'lucide-react';
import { Dialog } from '@headlessui/react';
import FieldHint from '@components/common/FieldHint';
import api from '@services/common/api';
import toast from 'react-hot-toast';

const TableFormModal = ({ isOpen, onClose, onSaved, branchId, editingTable }) => {
  const [formData, setFormData] = useState({
    number: '',
    capacity: '',
    status: 'available',
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (editingTable) {
      setFormData({
        number: editingTable.number || '',
        capacity: editingTable.capacity || '',
        status: editingTable.status || 'available',
        isActive: editingTable.isActive !== false,
      });
    } else {
      setFormData({ number: '', capacity: '', status: 'available', isActive: true });
    }
    setError(null);
  }, [editingTable, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const errs = {};
    if (!formData.number) errs.number = 'Table number is required';
    if (!formData.capacity) errs.capacity = 'Seating capacity is required';
    else if (Number(formData.capacity) <= 0) errs.capacity = 'Enter a valid capacity';

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setSubmitting(false);
      return;
    }

    try {
      const payload = {
        tableNumber: Number(formData.number),
        capacity: Number(formData.capacity),
        status: formData.status,
        isActive: formData.isActive,
      };

      if (editingTable) {
        await api.put(`/secure/api/v1/tables/${editingTable.id}`, payload);
      } else {
        await api.post(`/secure/api/v1/branches/${branchId}/tables`, payload);
      }

      onSaved?.();
      onClose();
    } catch (err) {
      console.error('Failed:', err);
      toast.error('Failed');
      setError(err.response?.data?.message || 'Failed to save table');
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const inputClass = `
    w-full rounded-lg border border-line bg-raised
    px-4 py-2.5 text-sm text-fg placeholder:text-fg-3
    outline-none transition-colors
    focus:border-accent focus:ring-2 focus:ring-accent/20
  `;

  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      <div className="fixed inset-0 bg-scrim/60" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="
            w-full max-w-md overflow-hidden rounded-2xl
            border border-line bg-raised shadow-pop animate-fade-up
          "
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
                <LayoutGrid className="h-5 w-5 text-accent-ink" />
              </div>
              <Dialog.Title className="text-lg font-bold text-fg">
                {editingTable ? 'Edit Table' : 'Add New Table'}
              </Dialog.Title>
            </div>
            <button
              onClick={onClose}
              className="
                inline-flex h-8 w-8 items-center justify-center
                rounded-lg text-fg-3 hover:bg-surface-2 hover:text-fg-2 btn-press
              "
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="space-y-4 px-5 py-5">
              {error && (
                <div className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-fg">Table Number</label>
                <input
                  type="number"
                  min="1"
                  value={formData.number}
                  onChange={(e) => {
                    updateField('number', e.target.value);
                    setFieldErrors((p) => ({ ...p, number: undefined }));
                  }}
                  className={`${inputClass} ${fieldErrors.number ? 'border-danger' : ''}`}
                  placeholder="9"
                  aria-required="true"
                  aria-invalid={fieldErrors.number ? 'true' : 'false'}
                  aria-describedby={fieldErrors.number ? 'err-table-number' : undefined}
                />
                {fieldErrors.number && (
                  <p id="err-table-number" className="mt-1.5 text-xs text-danger">
                    {fieldErrors.number}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="table-capacity"
                  className="mb-1.5 block text-sm font-medium text-fg"
                >
                  Seating Capacity{' '}
                  <FieldHint
                    id="hint-table-capacity"
                    label="Seating capacity"
                    text="Whole number, 1 or more"
                  />
                </label>
                <input
                  id="table-capacity"
                  type="number"
                  min="1"
                  value={formData.capacity}
                  onChange={(e) => {
                    updateField('capacity', e.target.value);
                    setFieldErrors((p) => ({ ...p, capacity: undefined }));
                  }}
                  className={`${inputClass} ${fieldErrors.capacity ? 'border-danger' : ''}`}
                  placeholder="4"
                  aria-required="true"
                  aria-invalid={fieldErrors.capacity ? 'true' : 'false'}
                  aria-describedby={[
                    'hint-table-capacity',
                    fieldErrors.capacity && 'err-table-capacity',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
                {fieldErrors.capacity && (
                  <p id="err-table-capacity" className="mt-1.5 text-xs text-danger">
                    {fieldErrors.capacity}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-fg">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  className={inputClass}
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="reserved">Reserved</option>
                </select>
              </div>
              {editingTable && (
                <label className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3">
                  <span className="text-sm font-medium text-fg">Active table</span>
                  <span className="relative inline-flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => updateField('isActive', e.target.checked)}
                      className="peer sr-only"
                    />
                    <span className="h-6 w-11 rounded-full bg-line-strong transition-colors peer-checked:bg-accent" />
                    <span className="absolute left-0.5 h-5 w-5 rounded-full bg-raised shadow transition-transform peer-checked:translate-x-5" />
                  </span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-3 border-t border-line px-5 py-4">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="
                  flex-1 rounded-lg border border-line px-4 py-2.5
                  text-sm font-medium text-fg-2
                  hover:bg-surface-2 btn-press disabled:cursor-not-allowed disabled:opacity-50
                "
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="
                  flex-1 inline-flex items-center justify-center gap-2
                  rounded-lg bg-accent-soft px-4 py-2.5
                  text-sm font-medium text-accent-ink
                  border border-accent-line
                  hover:bg-accent-line/40 btn-press disabled:cursor-not-allowed disabled:opacity-50
                "
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingTable ? 'Update Table' : 'Add Table'}
              </button>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default TableFormModal;

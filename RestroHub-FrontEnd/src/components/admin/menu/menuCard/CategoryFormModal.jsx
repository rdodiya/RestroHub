import { useState } from 'react';
import FieldHint from '@components/common/FieldHint';
import { Dialog } from '@headlessui/react';
import { X, Loader2, Tag, Type, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@services/common/api';

const CategoryFormModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // client-side validation
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Category name is required';
    else if (formData.name.trim().length < 2) errs.name = 'Minimum 2 characters';

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        name: formData.name,
        description: formData.description,
        isDelete: false,
      };

      await api.post('/secure/api/v1/categories/addCategory', payload);

      toast.success('Category created successfully');
      onClose();
      setFormData({ name: '', description: '' });
    } catch (err) {
      console.error('Category create failed:', err.response?.data || err);
      toast.error(err.response?.data?.message || 'Failed to save category. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onClose={onClose} className="app-ui font-ui relative z-50 text-fg">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-scrim/60" aria-hidden="true" />

      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel
          className="w-full max-w-lg bg-raised rounded-3xl shadow-pop animate-fade-up border
                               border-line overflow-hidden"
        >
          {/* ========== GRADIENT HEADER ========== */}
          <div
            className="bg-accent px-6 py-5
                        flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-on-accent/15 rounded-xl flex items-center justify-center">
                <Tag className="w-5 h-5 text-on-accent" />
              </div>
              <Dialog.Title className="text-xl font-bold text-on-accent">Add Category</Dialog.Title>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-on-accent/15 rounded-xl transition-colors"
            >
              <X className="w-5 h-5 text-on-accent" />
            </button>
          </div>

          {/* ========== FORM BODY ========== */}
          <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
            {/* Category Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="cat-name"
                className="flex items-center gap-2 text-sm font-semibold text-fg-2"
              >
                <Type className="w-4 h-4 text-accent" />
                Category Name
                <FieldHint id="hint-cat-name" label="Category name" text="2 to 50 characters" />
              </label>
              <input
                id="cat-name"
                type="text"
                value={formData.name}
                onChange={(e) => {
                  updateField('name', e.target.value);
                  setFieldErrors((p) => ({ ...p, name: undefined }));
                }}
                className={`w-full px-4 py-3 bg-surface rounded-xl
                         focus:ring-2 focus:ring-accent/20 focus:border-transparent
                         focus:bg-raised outline-none transition-colors text-fg
                         placeholder:text-fg-3 ${fieldErrors.name ? 'border-danger focus:ring-danger/20' : 'border-line'}`}
                placeholder="e.g. Starters"
                aria-required="true"
                aria-invalid={fieldErrors.name ? 'true' : 'false'}
                aria-describedby={['hint-cat-name', fieldErrors.name && 'err-cat-name']
                  .filter(Boolean)
                  .join(' ')}
                minLength={2}
                maxLength={50}
              />
              {fieldErrors.name && (
                <p id="err-cat-name" className="mt-1.5 text-xs text-danger">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label
                htmlFor="cat-description"
                className="flex items-center gap-2 text-sm font-semibold text-fg-2"
              >
                <FileText className="w-4 h-4 text-accent" />
                Description
                <FieldHint
                  id="hint-cat-description"
                  label="Description"
                  text="Up to 255 characters"
                />
              </label>
              <textarea
                id="cat-description"
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                className="w-full px-4 py-3 bg-surface border border-line rounded-xl
                         focus:ring-2 focus:ring-accent/20 focus:border-transparent
                         focus:bg-raised outline-none transition-colors text-fg
                         placeholder:text-fg-3 resize-none"
                rows={3}
                maxLength={255}
                placeholder="Describe this category..."
                aria-describedby="hint-cat-description"
              />
            </div>

            {/* ========== FOOTER BUTTONS ========== */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 border border-line rounded-xl
                         hover:bg-surface-2 transition-colors font-medium text-fg-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5
                         bg-accent  text-on-accent
                         rounded-xl hover:bg-accent-hover 
                         transition-colors font-semibold disabled:opacity-50
                        "
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Add Category
              </button>
            </div>
          </form>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
};

export default CategoryFormModal;

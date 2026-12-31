import { useState } from 'react';
import FieldHint from '@components/common/FieldHint';
import { Shield, Save, Loader2, Eye, EyeOff, AlertCircle, Check } from 'lucide-react';
import profileService from '../../../../services/user/profileService';
import toast from 'react-hot-toast';

// Defined at module level: declaring it inside SecurityCard remounted the input on every
// keystroke, so it lost focus after each character.
const inputClass = `
  w-full rounded-lg border bg-raised
  pl-4 pr-12 py-2.5 text-sm text-fg placeholder:text-fg-3
  outline-none transition-colors
  focus:border-accent-line focus:ring-2 focus:ring-accent/20
`;

const PasswordField = ({ label, hint, value, field, show, setShow, error, onChange }) => (
  <div>
    <label htmlFor={`pw-${field}`} className="mb-1.5 block text-sm font-medium text-fg">
      {label} <FieldHint id={`hint-${field}`} label={label} text={hint} />
    </label>
    <div className="relative">
      <input
        id={`pw-${field}`}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(field, e.target.value)}
        className={`${inputClass} ${error ? 'border-danger-line' : 'border-line'}`}
        placeholder="••••••••"
        required
        aria-required="true"
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={[`hint-${field}`, error && `err-${field}`].filter(Boolean).join(' ')}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-3 hover:text-fg-2 transition-colors"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
    {error && (
      <p id={`err-${field}`} className="mt-1 flex items-center gap-1 text-xs text-danger">
        <AlertCircle className="h-3 w-3" /> {error}
      </p>
    )}
  </div>
);

const SecurityCard = () => {
  const [saving, setSaving] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.currentPassword) errs.currentPassword = 'Required';
    if (!formData.newPassword || formData.newPassword.length < 8) {
      errs.newPassword = 'Min 8 characters';
    }
    if (formData.newPassword !== formData.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSaving(true);
      setSuccess(false);
      setErrors({});

      await profileService.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setSuccess(true);
      toast.success('Password changed successfully!');
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error('Password update failed:', err.response?.data || err);
      const msg =
        err.response?.data?.message || err.response?.data?.error || 'Current password is incorrect';
      setErrors({ currentPassword: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // Password strength
  const getStrength = (pw) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strength = getStrength(formData.newPassword);
  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-danger', 'bg-warn', 'bg-accent', 'bg-ok'];

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-raised">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft">
          <Shield className="h-5 w-5 text-accent-ink" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-fg sm:text-base">Change Password</h3>
          <p className="text-xs text-fg-3">Update your password to keep your account secure</p>
        </div>
      </div>

      {/* Success */}
      {success && (
        <div className="mx-4 mt-4 flex items-center gap-2 rounded-lg bg-ok-bg p-3 sm:mx-6">
          <Check className="h-4 w-4 text-ok" />
          <span className="text-sm font-medium text-ok">Password updated successfully!</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-4 py-5 sm:px-6">
          <PasswordField
            label="Current Password"
            hint="Needed to confirm it is you"
            value={formData.currentPassword}
            field="currentPassword"
            show={showCurrent}
            setShow={setShowCurrent}
            error={errors.currentPassword}
            onChange={handleFieldChange}
          />

          <PasswordField
            label="New Password"
            hint="At least 8 characters. Uppercase letters, numbers and symbols raise the strength meter"
            value={formData.newPassword}
            field="newPassword"
            show={showNew}
            setShow={setShowNew}
            error={errors.newPassword}
            onChange={handleFieldChange}
          />

          {/* Strength Indicator */}
          {formData.newPassword && (
            <div>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className={`h-1.5 flex-1 rounded-full ${
                      i <= strength ? strengthColors[strength] : 'bg-surface-2'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs text-fg-3">
                Strength: {strengthLabels[strength] || 'Too short'}
              </p>
            </div>
          )}

          <PasswordField
            label="Confirm New Password"
            hint="Type the new password again"
            value={formData.confirmPassword}
            field="confirmPassword"
            show={showConfirm}
            setShow={setShowConfirm}
            error={errors.confirmPassword}
            onChange={handleFieldChange}
          />

          {/* Info */}
          <div className="rounded-lg border border-accent-line bg-accent-soft p-3">
            <p className="text-xs leading-relaxed text-accent-ink">
              <strong>Requirements:</strong> Minimum 8 characters, with at least one uppercase
              letter, one number, and one special character.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-line px-4 py-4 sm:px-6">
          <button
            type="submit"
            disabled={saving}
            className="
              inline-flex items-center gap-1.5 rounded-lg
              bg-accent-soft px-4 py-2 text-sm font-medium text-accent-ink
              border border-accent-line hover:bg-accent-line/40
              transition-colors disabled:opacity-50
            "
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};

export default SecurityCard;

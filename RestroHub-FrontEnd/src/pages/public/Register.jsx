import usePageMeta from '@hooks/usePageMeta';
import FieldHint from '@components/common/FieldHint';
// src/pages/public/Register.jsx

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import toast from 'react-hot-toast';
import api from '@services/common/api';
import SpamGuard from '@components/common/SpamGuard';
import { ArrowLeft, Moon, Sun, Store } from 'lucide-react';
import { useTheme } from '@context/ThemeContext';

/* ──────────────────── SVG Icons ──────────────────── */

const UserIcon = () => (
  <svg
    className="fill-current text-fg-3"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
);

const EmailIcon = () => (
  <svg
    className="fill-current text-fg-3"
    width="22"
    height="22"
    viewBox="0 0 22 22"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M19.25 3.3H2.75C1.58 3.3.59 4.26.59 5.47v11.14c0 1.17.96 2.17 2.16 2.17h16.5c1.17 0 2.17-.96 2.17-2.17V5.43c0-1.17-1-2.13-2.17-2.13Zm0 1.55h.21L11 10.22 2.55 4.88h.2c.07 0 .13 0 .2.03h16.3Zm0 12.3H2.75c-.34 0-.62-.28-.62-.62V6.36L10.28 11.52c.2.14.44.2.68.2s.48-.07.68-.2L19.78 6.36v10.57c.07.34-.2.62-.53.62Z" />
  </svg>
);

const EyeIcon = () => (
  <svg
    className="fill-current text-fg-3"
    width="22"
    height="22"
    viewBox="0 0 22 22"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M16.15 6.81A10.08 10.08 0 0 0 10.86 4.48c-4.26 0-7.94 3.04-9.09 7.02a.94.94 0 0 0 0 .5c.72 2.63 2.49 4.78 4.83 6.05a9.81 9.81 0 0 0 5.25 1.41c4.24 0 7.93-3.04 9.07-7.02a.94.94 0 0 0 0-.5 10.11 10.11 0 0 0-4.83-6.04l1.06 1.12ZM10.86 17.39c-3.39 0-6.33-2.4-7.26-5.75a.4.4 0 0 1 0-.28c.93-3.36 3.87-5.75 7.26-5.75s6.33 2.4 7.26 5.75a.4.4 0 0 1 0 .28c-.93 3.36-3.87 5.75-7.26 5.75Z" />
    <path d="M10.86 7.67a3.83 3.83 0 1 0 0 7.66 3.83 3.83 0 0 0 0-7.66Zm0 6.16a2.33 2.33 0 1 1 0-4.66 2.33 2.33 0 0 1 0 4.66Z" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    className="fill-current text-fg-3"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M3.53 2.47a.75.75 0 0 0-1.06 1.06l18 18a.75.75 0 1 0 1.06-1.06l-18-18ZM22.68 12.55a11.25 11.25 0 0 1-2.63 3.81l-1.49-1.49a9.75 9.75 0 0 0 2.18-2.87.75.75 0 0 0 0-.59A9.98 9.98 0 0 0 12 5.25c-.96 0-1.9.14-2.77.4L7.62 4.04A11.19 11.19 0 0 1 12 3.25c5.09 0 9.27 3.29 10.68 7.3a.75.75 0 0 1 0 .5ZM15.75 12c0 .18-.01.36-.04.53l-4.24-4.24A3.75 3.75 0 0 1 15.75 12Zm-3.22 3.71-4.24-4.24A3.75 3.75 0 0 0 12.53 15.71ZM6.75 12c0-.18.01-.36.04-.53L4.15 8.83A11.24 11.24 0 0 0 1.32 11.5a.75.75 0 0 0 0 .5C2.73 16.21 6.91 19.5 12 19.5c1.12 0 2.19-.16 3.21-.47l-1.66-1.66a9.98 9.98 0 0 1-10.62-4.81A9.75 9.75 0 0 1 6.75 12Z" />
  </svg>
);

const SpinnerIcon = () => (
  <svg
    className="h-5 w-5 animate-spin text-on-accent"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 0 1 8-8V0C5.37 0 0 5.37 0 12h4Zm2 5.29A7.96 7.96 0 0 1 4 12H0c0 3.04 1.14 5.82 3 7.94l3-2.65Z"
    />
  </svg>
);

/* ──────────────────── Illustration ──────────────────── */

const Illustration = () => (
  <svg
    width="350"
    height="350"
    viewBox="0 0 350 350"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <ellipse className="fill-line" cx="175" cy="230" rx="120" ry="30" />
    <ellipse
      className="fill-raised stroke-accent"
      cx="175"
      cy="226"
      rx="105"
      ry="24"
      strokeWidth="2"
    />
    <path
      className="stroke-accent"
      d="M105 222 C105 160 245 160 245 222"
      fill="none"

      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle className="fill-accent" cx="175" cy="130" r="6" />
    <path
      className="stroke-accent-line"
      d="M150 115 Q148 100 152 88"

      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
    <path
      className="stroke-accent-line"
      d="M175 110 Q173 92 177 78"

      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
    <path
      className="stroke-accent-line"
      d="M200 115 Q198 100 202 88"

      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
    <circle className="fill-accent" cx="55" cy="100" r="5" opacity="0.15" />
    <circle className="fill-accent" cx="295" cy="90" r="7" opacity="0.1" />
  </svg>
);

/* ═══════════════════════════════════════════════════════
   REGISTER COMPONENT
   ═══════════════════════════════════════════════════════ */

const validationSchema = Yup.object({
  firstName: Yup.string().min(2, 'Minimum 2 characters').required('First name is required'),
  lastName: Yup.string().min(2, 'Minimum 2 characters').required('Last name is required'),
  email: Yup.string().email('Invalid email format').required('Email is required'),
  password: Yup.string()
    .min(8, 'Minimum 8 characters')
    .matches(
      /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])/,
      'Must contain uppercase, lowercase, number and special character'
    )
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password'), null], 'Passwords must match')
    .required('Confirm password is required'),
  restaurantName: Yup.string()
    .min(2, 'Minimum 2 characters')
    .required('Restaurant Name is required'),
});

const Register = () => {
  usePageMeta({
    title: 'Create your account | Restroly',
    description: 'Start free: create digital menus, QR ordering and UPI payment links in minutes.',
  });
  const { isDark, toggle } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [showVerificationScreen, setShowVerificationScreen] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const formik = useFormik({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      restaurantName: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      setIsLoading(true);
      try {
        const { confirmPassword, ...registerData } = values;
        const res = await api.post('/public/api/v1/auth/register', registerData);

        if (res.data.success) {
          setRegisteredEmail(values.email);
          setShowVerificationScreen(true);
          toast.success('Registration successful! Please check your email.');
        } else {
          toast.error(res.data.message || 'Registration failed');
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Registration failed. Try again.');
      } finally {
        setIsLoading(false);
      }
    },
  });

  const handleResendVerification = async () => {
    setIsResending(true);
    try {
      await api.post('/public/api/v1/auth/resend-verification', { email: registeredEmail });
      toast.success('Verification email resent! Please check your inbox.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend verification email.');
    } finally {
      setIsResending(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-lg border ${
      formik.touched[field] && formik.errors[field]
        ? 'border-danger focus:ring-danger/20'
        : 'border-line-strong focus:ring-accent/20'
    } bg-transparent py-4 pl-6 pr-12 text-fg placeholder:text-fg-3 outline-none transition-colors focus:border-accent focus:ring-2`;

  if (showVerificationScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-2 px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-raised p-10 shadow-pop text-center">
          <div className="mb-6 flex justify-center">
            <span className="text-6xl">📧</span>
          </div>
          <h2 className="mb-2 text-2xl font-bold text-fg">Check your email</h2>
          <p className="mb-2 text-sm text-fg-3">We sent a verification link to</p>
          <p className="mb-6 font-medium text-accent-ink">{registeredEmail}</p>
          <p className="mb-8 text-sm text-fg-3">
            Didn&apos;t receive the email? Check your spam folder or resend it.
          </p>
          <button
            onClick={handleResendVerification}
            disabled={isResending}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-3 font-medium text-on-accent btn-press hover:bg-accent-hover disabled:opacity-60"
          >
            {isResending ? (
              <>
                <SpinnerIcon /> Resending…
              </>
            ) : (
              'Resend Verification Email'
            )}
          </button>
          <Link to="/login" className="text-sm font-medium text-accent-ink hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-2 px-4 py-10 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1200px] overflow-hidden rounded-2xl border border-line bg-raised shadow-pop">
        <div className="flex flex-wrap">
          {/* LEFT PANEL */}
          <div className="hidden w-full items-center justify-center bg-accent-soft p-12 xl:flex xl:w-1/2">
            <div className="text-center">
              <Link to="/" className="mb-6 inline-block">
                <span className="text-4xl font-extrabold tracking-tight text-accent-ink">
                  🍽️ Restroly
                </span>
              </Link>
              <p className="mx-auto mb-10 max-w-sm text-lg leading-relaxed text-fg-2">
                Join our platform and take your restaurant to the next level.
              </p>
              <Illustration />
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div className="w-full xl:w-1/2">
            <div className="w-full px-6 py-12 sm:px-14 lg:px-20 xl:py-16">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                  title={'Switch to dark mode'}
                  className="rounded-lg p-2 text-fg-3 hover:bg-surface-2 hover:text-fg btn-press"
                >
                  {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>
              </div>
              <div className="mb-8 flex items-center justify-center xl:hidden">
                <span className="text-2xl font-bold text-accent-ink">🍽️ Restroly</span>
              </div>
              <Link
                to="/"
                className="mb-4 inline-flex items-center text-sm text-fg-2 transition-colors hover:text-fg gap-2"
              >
                <ArrowLeft size={15} />
                Back to Home
              </Link>
              <h2 className="mb-8 text-2xl font-bold text-fg sm:text-3xl">Create Account</h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  formik.handleSubmit(e);
                }}
                noValidate
              >
                <SpamGuard />
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="w-full">
                    <label
                      htmlFor="reg-firstName"
                      className="mb-2 block text-sm font-medium text-fg-2"
                    >
                      First Name{' '}
                      <FieldHint
                        id="hint-reg-firstName"
                        label="First name"
                        text="At least 2 characters"
                      />
                    </label>
                    <div className="relative">
                      <input
                        id="reg-firstName"
                        aria-describedby="hint-reg-firstName"
                        name="firstName"
                        type="text"
                        placeholder="John"
                        {...formik.getFieldProps('firstName')}
                        className={inputClass('firstName')}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2">
                        <UserIcon />
                      </span>
                    </div>
                    {formik.touched.firstName && formik.errors.firstName && (
                      <p className="mt-1.5 text-xs text-danger">{formik.errors.firstName}</p>
                    )}
                  </div>
                  <div className="w-full">
                    <label
                      htmlFor="reg-lastName"
                      className="mb-2 block text-sm font-medium text-fg-2"
                    >
                      Last Name{' '}
                      <FieldHint
                        id="hint-reg-lastName"
                        label="Last name"
                        text="At least 2 characters"
                      />
                    </label>
                    <div className="relative">
                      <input
                        id="reg-lastName"
                        aria-describedby="hint-reg-lastName"
                        name="lastName"
                        type="text"
                        placeholder="Doe"
                        {...formik.getFieldProps('lastName')}
                        className={inputClass('lastName')}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2">
                        <UserIcon />
                      </span>
                    </div>
                    {formik.touched.lastName && formik.errors.lastName && (
                      <p className="mt-1.5 text-xs text-danger">{formik.errors.lastName}</p>
                    )}
                  </div>
                </div>

                <div className="mt-5">
                  <label htmlFor="reg-email" className="mb-2 block text-sm font-medium text-fg-2">
                    Email{' '}
                    <FieldHint
                      id="hint-reg-email"
                      label="Email"
                      text="We send a verification email to this address"
                    />
                  </label>
                  <div className="relative">
                    <input
                      id="reg-email"
                      aria-describedby="hint-reg-email"
                      name="email"
                      type="email"
                      placeholder="john@example.com"
                      {...formik.getFieldProps('email')}
                      className={inputClass('email')}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2">
                      <EmailIcon />
                    </span>
                  </div>
                  {formik.touched.email && formik.errors.email && (
                    <p className="mt-1.5 text-xs text-danger">{formik.errors.email}</p>
                  )}
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="reg-password"
                    className="mb-2 block text-sm font-medium text-fg-2"
                  >
                    Password{' '}
                    <FieldHint
                      id="hint-reg-password"
                      label="Password"
                      text="At least 8 characters, with an uppercase letter, a lowercase letter, a number and one of @ # $ % ^ & + = !"
                    />
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      aria-describedby="hint-reg-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...formik.getFieldProps('password')}
                      className={inputClass('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-3"
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                  {formik.touched.password && formik.errors.password && (
                    <p className="mt-1.5 text-xs text-danger">{formik.errors.password}</p>
                  )}
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="reg-confirmPassword"
                    className="mb-2 block text-sm font-medium text-fg-2"
                  >
                    Confirm Password{' '}
                    <FieldHint
                      id="hint-reg-confirmPassword"
                      label="Confirm password"
                      text="Type the same password again"
                    />
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirmPassword"
                      aria-describedby="hint-reg-confirmPassword"
                      name="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      {...formik.getFieldProps('confirmPassword')}
                      className={inputClass('confirmPassword')}
                    />
                  </div>
                  {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                    <p className="mt-1.5 text-xs text-danger">{formik.errors.confirmPassword}</p>
                  )}
                </div>

                <div className="mt-5 mb-6">
                  <label
                    htmlFor="reg-restaurantName"
                    className="mb-2 block text-sm font-medium text-fg-2"
                  >
                    Restaurant Name{' '}
                    <FieldHint
                      id="hint-reg-restaurantName"
                      label="Restaurant name"
                      text="At least 2 characters. You can change it later in Profile"
                    />
                  </label>
                  <div className="relative">
                    <input
                      id="reg-restaurantName"
                      aria-describedby="hint-reg-restaurantName"
                      name="restaurantName"
                      type="text"
                      placeholder="My Awesome Restaurant"
                      {...formik.getFieldProps('restaurantName')}
                      className={inputClass('restaurantName')}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-fg-3">
                      <Store size={22} />
                    </span>
                  </div>
                  {formik.touched.restaurantName && formik.errors.restaurantName && (
                    <p className="mt-1.5 text-xs text-danger">{formik.errors.restaurantName}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mb-5 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 py-4 text-base font-medium text-on-accent btn-press hover:bg-accent-hover disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <SpinnerIcon /> Registering…
                    </>
                  ) : (
                    'Sign Up'
                  )}
                </button>

                <p className="mt-8 text-center text-sm text-fg-3">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-accent-ink hover:underline">
                    Sign In
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;

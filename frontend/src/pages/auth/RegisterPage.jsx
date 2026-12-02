import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormField } from '../../components/FormField';
import { ErrorBanner } from '../../components/ErrorBanner';
import { PasswordChecklist } from '../../components/PasswordChecklist';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validators';
import { extractApiError } from '../../services/apiClient';
import { ROLE_HOME_PATHS } from '../../utils/constants';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {
      name: validateName(form.name, 'Full Name'),
      email: validateEmail(form.email),
      address: validateAddress(form.address, 'Address'),
      password: validatePassword(form.password),
    };

    const filteredErrors = Object.fromEntries(
      Object.entries(errors).filter(([, msg]) => Boolean(msg))
    );

    if (Object.keys(filteredErrors).length > 0) {
      setFieldErrors(filteredErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        password: form.password,
      });
      toast.success('Account created successfully');
      navigate(ROLE_HOME_PATHS[user.role] || '/stores', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Registration failed');
      setServerError(parsed.message);
      if (parsed.details) {
        setFieldErrors(parsed.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Register as a user to browse stores and submit ratings"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ErrorBanner message={serverError} />

        <FormField
          id="reg-name"
          label="Full Name"
          required
          error={fieldErrors.name}
          hint="Minimum 20 characters, maximum 60 characters"
          charCount={form.name.trim().length}
          maxChars={60}
        >
          <input
            id="reg-name"
            type="text"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Jonathan Alexander Reed"
            maxLength={60}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
          />
        </FormField>

        <FormField
          id="reg-email"
          label="Email Address"
          required
          error={fieldErrors.email}
        >
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
          />
        </FormField>

        <FormField
          id="reg-address"
          label="Address"
          required
          error={fieldErrors.address}
          charCount={form.address.trim().length}
          maxChars={400}
        >
          <textarea
            id="reg-address"
            rows={3}
            value={form.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="Street address, city, state, postal code"
            maxLength={400}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
          />
        </FormField>

        <FormField
          id="reg-password"
          label="Password"
          required
          error={fieldErrors.password}
        >
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="8-16 characters"
              maxLength={16}
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <PasswordChecklist password={form.password} />
        </FormField>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-md bg-navy-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>

        <div className="border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-navy-900 hover:underline">
            Sign in
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}

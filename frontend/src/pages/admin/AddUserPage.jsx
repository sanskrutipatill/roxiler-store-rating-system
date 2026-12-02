import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { FormField } from '../../components/FormField';
import { ErrorBanner } from '../../components/ErrorBanner';
import { PasswordChecklist } from '../../components/PasswordChecklist';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validators';

export function AddUserPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    address: '',
    role: ROLES.NORMAL_USER,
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
      name: validateName(form.name, 'Name'),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      address: validateAddress(form.address, 'Address'),
      role: !Object.values(ROLES).includes(form.role)
        ? 'Please select a valid role'
        : '',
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
      await adminService.createUser({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        address: form.address.trim(),
        role: form.role,
      });
      toast.success('User account created successfully');
      navigate('/admin/users');
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to create user');
      setServerError(parsed.message);
      if (parsed.details) {
        setFieldErrors(parsed.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Add User"
      description="Provision a new System Administrator, Normal User, or Store Owner account"
      actions={
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>
      }
    >
      <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <ErrorBanner message={serverError} />

          <FormField
            id="user-name"
            label="Full Name"
            required
            error={fieldErrors.name}
            hint="Minimum 20 characters, maximum 60 characters"
            charCount={form.name.trim().length}
            maxChars={60}
          >
            <input
              id="user-name"
              type="text"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Catherine Elizabeth Sterling"
              maxLength={60}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              id="user-email"
              label="Email Address"
              required
              error={fieldErrors.email}
            >
              <input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="user@company.com"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </FormField>

            <FormField
              id="user-role"
              label="Account Role"
              required
              error={fieldErrors.role}
            >
              <select
                id="user-role"
                value={form.role}
                onChange={(e) => updateField('role', e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              >
                <option value={ROLES.NORMAL_USER}>Normal User</option>
                <option value={ROLES.STORE_OWNER}>Store Owner</option>
                <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
              </select>
            </FormField>
          </div>

          <FormField
            id="user-address"
            label="Address"
            required
            error={fieldErrors.address}
            charCount={form.address.trim().length}
            maxChars={400}
          >
            <textarea
              id="user-address"
              rows={3}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Street address, city, state, postal code"
              maxLength={400}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </FormField>

          <FormField
            id="user-password"
            label="Initial Password"
            required
            error={fieldErrors.password}
          >
            <div className="relative">
              <input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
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

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <Link
              to="/admin/users"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating User...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

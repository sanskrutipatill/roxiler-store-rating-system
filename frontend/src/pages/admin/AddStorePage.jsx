import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { FormField } from '../../components/FormField';
import { ErrorBanner } from '../../components/ErrorBanner';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';
import {
  validateAddress,
  validateEmail,
  validateName,
} from '../../utils/validators';

export function AddStorePage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [owners, setOwners] = useState([]);
  const [loadingOwners, setLoadingOwners] = useState(true);
  const [ownersError, setOwnersError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerId: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOwners = async () => {
    setLoadingOwners(true);
    setOwnersError('');
    try {
      const list = await adminService.listStoreOwners();
      setOwners(list);
      if (list.length > 0) {
        setForm((prev) => ({
          ...prev,
          ownerId: prev.ownerId || String(list[0].id),
        }));
      }
    } catch (err) {
      setOwnersError(
        extractApiError(err, 'Failed to load store owner accounts').message
      );
    } finally {
      setLoadingOwners(false);
    }
  };

  useEffect(() => {
    loadOwners();
  }, []);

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
      name: validateName(form.name, 'Store Name'),
      email: validateEmail(form.email),
      address: validateAddress(form.address, 'Store Address'),
      ownerId: !form.ownerId ? 'Please select a Store Owner' : '',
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
      await adminService.createStore({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        address: form.address.trim(),
        ownerId: Number(form.ownerId),
      });
      toast.success('Store registered successfully');
      navigate('/admin/stores');
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to register store');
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
      title="Add Store"
      description="Register a new store and link it to a Store Owner account"
      actions={
        <Link
          to="/admin/stores"
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Stores
        </Link>
      }
    >
      <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        {loadingOwners ? (
          <LoadingSpinner label="Loading store owners..." />
        ) : ownersError ? (
          <ErrorBanner message={ownersError} onRetry={loadOwners} />
        ) : owners.length === 0 ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h2 className="text-sm font-semibold text-amber-900">
                  No Store Owner accounts available
                </h2>
                <p className="mt-1 text-sm text-amber-800">
                  Every store must be assigned to a user with the Store Owner role.
                  Create a Store Owner account first before registering a store.
                </p>
                <Link
                  to="/admin/users/new"
                  className="mt-3 inline-flex items-center rounded-md bg-navy-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-navy-800"
                >
                  Create Store Owner Account
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <ErrorBanner message={serverError} />

            <FormField
              id="store-name"
              label="Store Name"
              required
              error={fieldErrors.name}
              hint="Minimum 20 characters, maximum 60 characters"
              charCount={form.name.trim().length}
              maxChars={60}
            >
              <input
                id="store-name"
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Harborview Artisan Coffee & Bakery"
                maxLength={60}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </FormField>

            <FormField
              id="store-email"
              label="Store Contact Email"
              required
              error={fieldErrors.email}
            >
              <input
                id="store-email"
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="contact@storefront.com"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </FormField>

            <FormField
              id="store-owner"
              label="Store Owner"
              required
              error={fieldErrors.ownerId}
              hint="Select the Store Owner responsible for this location"
            >
              <select
                id="store-owner"
                value={form.ownerId}
                onChange={(e) => updateField('ownerId', e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              >
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="store-address"
              label="Store Address"
              required
              error={fieldErrors.address}
              charCount={form.address.trim().length}
              maxChars={400}
            >
              <textarea
                id="store-address"
                rows={3}
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Street address, suite, city, state, postal code"
                maxLength={400}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </FormField>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
              <Link
                to="/admin/stores"
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Registering Store...' : 'Register Store'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}

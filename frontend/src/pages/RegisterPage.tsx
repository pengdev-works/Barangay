import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Barangay } from '../@types';
import { barangayApi } from '../api/barangay.api';
import { authApi } from '../api/auth.api';
import { getErrorMessage } from '../api/client';
import { useToast } from '../components/Toast';

export function RegisterPage() {
  const { showToast } = useToast();
  const [barangays, setBarangays] = useState<Barangay[]>([]);
  const [loadingBarangays, setLoadingBarangays] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    barangayId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
    email: '',
    password: '',
    confirmPassword: '',
    birthDate: '',
    gender: 'MALE',
    civilStatus: 'SINGLE',
    contactNumber: '',
    purokOrSitio: '',
    address: '',
  });

  useEffect(() => {
    barangayApi
      .getPublic()
      .then(setBarangays)
      .catch(() => setError('Unable to load participating barangays. Please check your connection.'))
      .finally(() => setLoadingBarangays(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const passwordChecks = {
    length: form.password.length >= 8,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    match: form.password.length > 0 && form.password === form.confirmPassword,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { confirmPassword: _cp, ...payload } = form;
      await authApi.register(payload);
      showToast('Registration submitted! Pending barangay verification.', 'success');
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Registration Submitted</h2>
          <p className="text-sm text-slate-600">
            Your resident account has been created and is currently{' '}
            <strong>Pending Barangay Verification</strong>. Once your barangay secretary or captain
            verifies your residency, you can submit certificate requests and complaints.
          </p>
          <Link
            to="/login"
            className="inline-block w-full rounded-lg bg-blue-800 hover:bg-blue-900 text-white font-medium py-2.5 text-sm"
          >
            Proceed to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#091a32] via-[#0f294a] to-[#163b6b] flex items-center justify-center p-4 py-10">
      <div className="animate-scale-in w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-blue-800 via-amber-500 to-blue-800" />
        <div className="p-8">
        <div className="flex items-center gap-3 mb-6">
          <img
            src="/lapaz-logo.jpg"
            alt="Municipality of La Paz, Abra Seal"
            className="w-12 h-12 rounded-full object-cover border border-slate-200 bg-white p-0.5 shadow-2xs shrink-0"
          />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Resident Registration — La Paz BMIS</h1>
            <p className="text-xs text-slate-500">
              Your account requires barangay verification before official records can be accessed.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loadingBarangays && barangays.length === 0 && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-sm text-amber-900">
            No participating barangays are active yet. Please contact the Municipal Administrator to
            register your barangay first.
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Barangay *</label>
            <select
              name="barangayId"
              required
              disabled={loadingBarangays || barangays.length === 0}
              value={form.barangayId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
            >
              <option value="">
                {loadingBarangays ? 'Loading barangays...' : 'Select your barangay...'}
              </option>
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
            <input
              name="firstName"
              required
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Middle Name</label>
            <input
              name="middleName"
              value={form.middleName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
            <input
              name="lastName"
              required
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Suffix</label>
            <input
              name="suffix"
              placeholder="Jr., Sr., III"
              value={form.suffix}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Birth Date *</label>
            <input
              type="date"
              name="birthDate"
              required
              value={form.birthDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Gender *</label>
            <select
              name="gender"
              value={form.gender}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Civil Status *</label>
            <select
              name="civilStatus"
              value={form.civilStatus}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="SINGLE">Single</option>
              <option value="MARRIED">Married</option>
              <option value="WIDOWED">Widowed</option>
              <option value="SEPARATED">Separated</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number</label>
            <input
              name="contactNumber"
              value={form.contactNumber}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="09XXXXXXXXX"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Purok / Sitio *</label>
            <input
              name="purokOrSitio"
              required
              value={form.purokOrSitio}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Complete Address *</label>
            <input
              name="address"
              required
              value={form.address}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              name="email"
              required
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password *</label>
            <input
              type="password"
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm Password *</label>
            <input
              type="password"
              name="confirmPassword"
              required
              value={form.confirmPassword}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-3 text-xs text-slate-500">
            <span className={passwordChecks.length ? 'text-emerald-700 font-medium' : ''}>
              • 8+ characters
            </span>
            <span className={passwordChecks.upper ? 'text-emerald-700 font-medium' : ''}>
              • Uppercase letter
            </span>
            <span className={passwordChecks.lower ? 'text-emerald-700 font-medium' : ''}>
              • Lowercase letter
            </span>
            <span className={passwordChecks.number ? 'text-emerald-700 font-medium' : ''}>
              • Number
            </span>
            <span className={passwordChecks.match ? 'text-emerald-700 font-medium' : ''}>
              • Passwords match
            </span>
          </div>

          <div className="md:col-span-2 flex items-center justify-between pt-2">
            <Link to="/login" className="text-sm text-blue-700 hover:underline">
              Already have an account? Sign in
            </Link>
            <button
              type="submit"
              disabled={submitting || barangays.length === 0}
              className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-60 text-white font-medium px-6 py-2.5 text-sm"
            >
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}

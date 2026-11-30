import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../api/client';
import { useToast } from '../components/Toast';
import { LoadingScreen } from '../components/LoadingScreen';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Signed in successfully', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitting) {
    return <LoadingScreen message="Signing in to La Paz BMIS..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#091a32] via-[#0f294a] to-[#163b6b] flex items-center justify-center p-4">
      <div className="animate-scale-in w-full max-w-md bg-white rounded-2xl shadow-2xl border border-white/10 overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-blue-800 via-amber-500 to-blue-800" />
        <div className="p-8">
          <div className="flex items-center gap-3.5 mb-6">
            <img
              src="/lapaz-logo.jpg"
              alt="Municipality of La Paz, Abra Seal"
              className="w-14 h-14 rounded-full object-cover border border-slate-200 bg-white p-0.5 shadow-sm"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-800">
                Province of Abra
              </p>
              <h1 className="text-xl font-bold text-slate-900 leading-tight">La Paz BMIS</h1>
              <p className="text-xs text-slate-500">Municipality of La Paz, Abra</p>
            </div>
          </div>

        <h2 className="text-lg font-semibold text-slate-800 mb-1">Sign in to your account</h2>
        <p className="text-sm text-slate-500 mb-6">
          Access barangay services, records, and municipal administration.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              placeholder="name@lapazabra.gov.ph"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              placeholder="••••••••"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link to="/forgot-password" className="text-blue-700 hover:underline font-medium">
              Forgot password?
            </Link>
            <Link to="/register" className="text-blue-700 hover:underline font-medium">
              Resident Registration
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0f294a] hover:bg-[#163b6b] disabled:opacity-60 text-white font-medium py-2.5 text-sm shadow-xs"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}

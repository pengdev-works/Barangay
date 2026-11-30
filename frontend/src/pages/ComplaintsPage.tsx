import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface ComplaintRow {
  id: string;
  referenceNumber: string;
  subject: string;
  category: string;
  incidentDate: string;
  incidentLocation: string;
  status: string;
  complainant: { firstName: string; lastName: string };
}

export function ComplaintsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<ComplaintRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    subject: '',
    category: 'Community Dispute',
    incidentDate: '',
    incidentLocation: '',
    description: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<ComplaintRow[]>>('/complaints', { params: { limit: 30 } });
      setItems(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/complaints', form);
      showToast('Complaint submitted', 'success');
      setShowNew(false);
      setForm({ subject: '', category: 'Community Dispute', incidentDate: '', incidentLocation: '', description: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await apiClient.patch(`/complaints/${id}/status`, { status });
      showToast('Complaint updated', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Complaints & Concerns</h2>
          <p className="text-sm text-slate-500">Submit and track barangay-level complaints.</p>
        </div>
        {user?.role === 'RESIDENT' && (
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Submit Complaint
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Ref No.</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Complainant</th>
              <th className="px-4 py-3">Status</th>
              {user?.role !== 'RESIDENT' && <th className="px-4 py-3 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading complaints...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No complaints recorded.
                </td>
              </tr>
            ) : (
              items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{c.referenceNumber}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{c.subject}</td>
                  <td className="px-4 py-3 text-slate-600">{c.category}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {c.complainant.firstName} {c.complainant.lastName}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  {user?.role !== 'RESIDENT' && (
                    <td className="px-4 py-3 text-right space-x-1.5">
                      {c.status !== 'RESOLVED' && c.status !== 'DISMISSED' && (
                        <>
                          <button
                            onClick={() => updateStatus(c.id, 'IN_PROGRESS')}
                            className="rounded bg-blue-700 text-white px-2.5 py-1 text-xs font-medium"
                          >
                            In Progress
                          </button>
                          <button
                            onClick={() => updateStatus(c.id, 'RESOLVED')}
                            className="rounded bg-emerald-600 text-white px-2.5 py-1 text-xs font-medium"
                          >
                            Resolve
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Submit Complaint</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject *</label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Incident Date *</label>
                  <input
                    type="date"
                    required
                    value={form.incidentDate}
                    onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Incident Location *</label>
                <input
                  required
                  value={form.incidentLocation}
                  onChange={(e) => setForm({ ...form, incidentLocation: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Details *</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNew(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

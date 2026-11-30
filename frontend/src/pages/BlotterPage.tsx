import React, { useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface BlotterRow {
  id: string;
  caseNumber: string;
  incidentDate: string;
  incidentLocation: string;
  complainantName: string;
  respondentName: string;
  status: string;
}

export function BlotterPage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<BlotterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    incidentDate: '',
    incidentLocation: '',
    complainantName: '',
    respondentName: '',
    narrative: '',
    actionTaken: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<BlotterRow[]>>('/blotter', { params: { limit: 30 } });
      setRecords(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/blotter', form);
      showToast('Blotter record saved', 'success');
      setShowNew(false);
      setForm({
        incidentDate: '',
        incidentLocation: '',
        complainantName: '',
        respondentName: '',
        narrative: '',
        actionTaken: '',
      });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await apiClient.patch(`/blotter/${id}`, { status });
      showToast('Blotter case updated', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-blue-800" />
            <h2 className="text-xl font-bold text-slate-900">Confidential Blotter Records</h2>
          </div>
          <p className="text-sm text-slate-500">
            Restricted to authorized barangay officials only. Never exposed to public feeds.
          </p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Blotter Entry
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Case No.</th>
              <th className="px-4 py-3">Incident Date</th>
              <th className="px-4 py-3">Complainant</th>
              <th className="px-4 py-3">Respondent</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading blotter records...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No blotter records found.
                </td>
              </tr>
            ) : (
              records.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{b.caseNumber}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(b.incidentDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-slate-900">{b.complainantName}</td>
                  <td className="px-4 py-3 text-slate-900">{b.respondentName}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    {b.status !== 'SETTLED' && b.status !== 'CLOSED' && (
                      <>
                        <button
                          onClick={() => updateStatus(b.id, 'MEDIATION')}
                          className="rounded bg-amber-600 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          Mediation
                        </button>
                        <button
                          onClick={() => updateStatus(b.id, 'SETTLED')}
                          className="rounded bg-emerald-600 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          Settle
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Record Blotter Case</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location *</label>
                  <input
                    required
                    value={form.incidentLocation}
                    onChange={(e) => setForm({ ...form, incidentLocation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Complainant *</label>
                  <input
                    required
                    value={form.complainantName}
                    onChange={(e) => setForm({ ...form, complainantName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Respondent *</label>
                  <input
                    required
                    value={form.respondentName}
                    onChange={(e) => setForm({ ...form, respondentName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Narrative *</label>
                <textarea
                  required
                  rows={3}
                  value={form.narrative}
                  onChange={(e) => setForm({ ...form, narrative: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Action Taken</label>
                <input
                  value={form.actionTaken}
                  onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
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
                  Record Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

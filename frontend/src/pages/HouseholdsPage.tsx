import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface HouseholdRow {
  id: string;
  householdNumber: string;
  address: string;
  purokOrSitio: string;
  status: string;
  headResident?: { id: string; firstName: string; lastName: string; residentCode: string } | null;
  _count?: { members: number };
}

export function HouseholdsPage() {
  const { showToast } = useToast();
  const [households, setHouseholds] = useState<HouseholdRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ householdNumber: '', purokOrSitio: '', address: '' });

  const [selectedHousehold, setSelectedHousehold] = useState<any>(null);
  const [residents, setResidents] = useState<
    { id: string; residentCode: string; firstName: string; lastName: string }[]
  >([]);
  const [memberForm, setMemberForm] = useState({
    residentId: '',
    relationshipToHead: 'Member',
    isHead: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<HouseholdRow[]>>('/households', {
        params: { search: search || undefined, limit: 50 },
      });
      setHouseholds(res.data.data);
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
      await apiClient.post('/households', form);
      showToast('Household created', 'success');
      setShowCreate(false);
      setForm({ householdNumber: '', purokOrSitio: '', address: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openMembers = async (id: string) => {
    try {
      const [hhRes, resRes] = await Promise.all([
        apiClient.get<ApiResponse<any>>(`/households/${id}`),
        apiClient.get<ApiResponse<any[]>>('/residents', { params: { limit: 100 } }),
      ]);
      setSelectedHousehold(hhRes.data.data);
      setResidents(resRes.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHousehold) return;
    try {
      await apiClient.post(`/households/${selectedHousehold.id}/members`, memberForm);
      showToast('Member added to household', 'success');
      setMemberForm({ residentId: '', relationshipToHead: 'Member', isHead: false });
      await openMembers(selectedHousehold.id);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!selectedHousehold) return;
    try {
      await apiClient.delete(`/households/${selectedHousehold.id}/members/${memberId}`);
      showToast('Member removed', 'success');
      await openMembers(selectedHousehold.id);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Households</h2>
          <p className="text-sm text-slate-500">Manage household records and membership.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Household
        </button>
      </div>

      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search household number, purok, or address..."
          className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <button
          onClick={load}
          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium"
        >
          Search
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Household No.</th>
              <th className="px-4 py-3">Purok / Sitio</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3">Household Head</th>
              <th className="px-4 py-3">Members</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading households...
                </td>
              </tr>
            ) : households.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No households found.
                </td>
              </tr>
            ) : (
              households.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{h.householdNumber}</td>
                  <td className="px-4 py-3 text-slate-700">{h.purokOrSitio}</td>
                  <td className="px-4 py-3 text-slate-600">{h.address}</td>
                  <td className="px-4 py-3 text-slate-800">
                    {h.headResident
                      ? `${h.headResident.firstName} ${h.headResident.lastName}`
                      : 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{h._count?.members ?? 0}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={h.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openMembers(h.id)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Members
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Create Household</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Household Number *</label>
                <input
                  required
                  placeholder="e.g. HH-001"
                  value={form.householdNumber}
                  onChange={(e) => setForm({ ...form, householdNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Purok / Sitio *</label>
                <input
                  required
                  value={form.purokOrSitio}
                  onChange={(e) => setForm({ ...form, purokOrSitio: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address *</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedHousehold && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Household {selectedHousehold.householdNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedHousehold.purokOrSitio} — {selectedHousehold.address}
                </p>
              </div>
              <button
                onClick={() => setSelectedHousehold(null)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Current Members ({selectedHousehold.members?.length ?? 0})
              </h4>
              {selectedHousehold.members?.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">No members assigned to this household yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {selectedHousehold.members?.map((m: any) => (
                    <div key={m.id} className="px-3 py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium text-slate-900">
                          {m.resident.firstName} {m.resident.lastName}
                        </span>
                        <span className="ml-2 font-mono text-xs text-slate-400">
                          {m.resident.residentCode}
                        </span>
                        <div className="text-xs text-slate-500">
                          {m.relationshipToHead}
                          {m.isHead && (
                            <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[10px]">
                              Household Head
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveMember(m.id)}
                        className="p-1.5 rounded text-red-600 hover:bg-red-50"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAddMember} className="border-t border-slate-200 pt-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Add Member
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Resident *</label>
                  <select
                    required
                    value={memberForm.residentId}
                    onChange={(e) => setMemberForm({ ...memberForm, residentId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select resident...</option>
                    {residents.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.lastName}, {r.firstName} ({r.residentCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Relationship to Head *
                  </label>
                  <input
                    required
                    value={memberForm.relationshipToHead}
                    onChange={(e) =>
                      setMemberForm({ ...memberForm, relationshipToHead: e.target.value })
                    }
                    placeholder="e.g. Head, Spouse, Child"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={memberForm.isHead}
                    onChange={(e) => setMemberForm({ ...memberForm, isHead: e.target.checked })}
                  />
                  Set as Household Head
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

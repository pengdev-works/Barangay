import React, { useEffect, useState } from 'react';
import { Archive, Check, Pencil, Plus, RotateCcw, XCircle } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse, PaginationMeta } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface ResidentRow {
  id: string;
  residentCode: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  gender: string;
  birthDate: string;
  purokOrSitio: string;
  address: string;
  contactNumber?: string;
  residencyStatus: string;
  verificationStatus: string;
  isVoter: boolean;
  isIndigent: boolean;
  isArchived: boolean;
}

export function ResidentsPage() {
  const { showToast } = useToast();
  const [residents, setResidents] = useState<ResidentRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<ResidentRow | null>(null);
  const [editForm, setEditForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    contactNumber: '',
    purokOrSitio: '',
    address: '',
    residencyStatus: 'PERMANENT',
    isVoter: false,
    isIndigent: false,
  });

  const [form, setForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    birthDate: '',
    gender: 'MALE',
    civilStatus: 'SINGLE',
    contactNumber: '',
    purokOrSitio: '',
    address: '',
    residencyStatus: 'PERMANENT',
    isVoter: false,
    isIndigent: false,
  });

  const load = async (p = page) => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<ResidentRow[]>>('/residents', {
        params: {
          page: p,
          limit: 15,
          search: search || undefined,
          verificationStatus: verificationFilter || undefined,
        },
      });
      setResidents(res.data.data);
      setMeta(res.data.meta ?? null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, verificationFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/residents', form);
      showToast('Resident record created', 'success');
      setShowCreate(false);
      load(1);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleVerify = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await apiClient.patch(`/residents/${id}/verify`, { verificationStatus: status });
      showToast(`Resident ${status.toLowerCase()}`, 'success');
      load(page);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openEdit = (r: ResidentRow) => {
    setEditTarget(r);
    setEditForm({
      firstName: r.firstName,
      middleName: r.middleName || '',
      lastName: r.lastName,
      contactNumber: r.contactNumber || '',
      purokOrSitio: r.purokOrSitio,
      address: r.address,
      residencyStatus: r.residencyStatus,
      isVoter: r.isVoter,
      isIndigent: r.isIndigent,
    });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await apiClient.patch(`/residents/${editTarget.id}`, editForm);
      showToast('Resident profile updated', 'success');
      setEditTarget(null);
      load(page);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleArchiveToggle = async (r: ResidentRow) => {
    try {
      await apiClient.patch(`/residents/${r.id}/archive`, { isArchived: !r.isArchived });
      showToast(r.isArchived ? 'Resident restored' : 'Resident archived', 'success');
      load(page);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Resident Registry</h2>
          <p className="text-sm text-slate-500">
            Manage resident profiles, residency status, and account verifications.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Resident
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, code, or address..."
          className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <select
          value={verificationFilter}
          onChange={(e) => {
            setPage(1);
            setVerificationFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Verification Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <button
          onClick={() => {
            setPage(1);
            load(1);
          }}
          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium"
        >
          Search
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Full Name</th>
              <th className="px-4 py-3">Purok / Sitio</th>
              <th className="px-4 py-3">Residency</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading residents...
                </td>
              </tr>
            ) : residents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No resident records found.
                </td>
              </tr>
            ) : (
              residents.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.residentCode}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.lastName}, {r.firstName} {r.middleName || ''}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.purokOrSitio}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.residencyStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.verificationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {r.verificationStatus === 'PENDING' && (
                      <>
                        <button
                          onClick={() => handleVerify(r.id, 'VERIFIED')}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Verify
                        </button>
                        <button
                          onClick={() => handleVerify(r.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => openEdit(r)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleArchiveToggle(r)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {r.isArchived ? (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="w-3 h-3" />
                          Archive
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="space-x-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50 bg-white"
            >
              Previous
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50 bg-white"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Add Resident Record</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">First Name *</label>
                <input
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Last Name *</label>
                <input
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Birth Date *</label>
                <input
                  type="date"
                  required
                  value={form.birthDate}
                  onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gender *</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Purok / Sitio *</label>
                <input
                  required
                  value={form.purokOrSitio}
                  onChange={(e) => setForm({ ...form, purokOrSitio: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact Number</label>
                <input
                  value={form.contactNumber}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Address *</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="isVoter"
                  type="checkbox"
                  checked={form.isVoter}
                  onChange={(e) => setForm({ ...form, isVoter: e.target.checked })}
                />
                <label htmlFor="isVoter" className="text-sm text-slate-700">
                  Registered Voter
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="isIndigent"
                  type="checkbox"
                  checked={form.isIndigent}
                  onChange={(e) => setForm({ ...form, isIndigent: e.target.checked })}
                />
                <label htmlFor="isIndigent" className="text-sm text-slate-700">
                  Indigent
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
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
                  Save Resident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">
              Edit Resident ({editTarget.residentCode})
            </h3>
            <form onSubmit={handleEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">First Name *</label>
                <input
                  required
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Last Name *</label>
                <input
                  required
                  value={editForm.lastName}
                  onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Purok / Sitio *</label>
                <input
                  required
                  value={editForm.purokOrSitio}
                  onChange={(e) => setEditForm({ ...editForm, purokOrSitio: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Residency Status</label>
                <select
                  value={editForm.residencyStatus}
                  onChange={(e) => setEditForm({ ...editForm, residencyStatus: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="PERMANENT">Permanent</option>
                  <option value="TEMPORARY">Temporary</option>
                  <option value="TRANSFERRED">Transferred</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact Number</label>
                <input
                  value={editForm.contactNumber}
                  onChange={(e) => setEditForm({ ...editForm, contactNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Address *</label>
                <input
                  required
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="editIsVoter"
                  type="checkbox"
                  checked={editForm.isVoter}
                  onChange={(e) => setEditForm({ ...editForm, isVoter: e.target.checked })}
                />
                <label htmlFor="editIsVoter" className="text-sm text-slate-700">
                  Registered Voter
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="editIsIndigent"
                  type="checkbox"
                  checked={editForm.isIndigent}
                  onChange={(e) => setEditForm({ ...editForm, isIndigent: e.target.checked })}
                />
                <label htmlFor="editIsIndigent" className="text-sm text-slate-700">
                  Indigent
                </label>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  Update Resident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

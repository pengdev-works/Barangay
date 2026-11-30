import React, { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, UserPlus } from 'lucide-react';
import { Barangay } from '../@types';
import { barangayApi } from '../api/barangay.api';
import { getErrorMessage } from '../api/client';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

export function BarangaysPage() {
  const { showToast } = useToast();
  const [barangays, setBarangays] = useState<Barangay[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Barangay | null>(null);
  const [viewTarget, setViewTarget] = useState<any>(null);
  const [assignTarget, setAssignTarget] = useState<Barangay | null>(null);

  const [form, setForm] = useState({
    code: '',
    name: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
  });

  const [editForm, setEditForm] = useState({
    name: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
  });

  const [officialForm, setOfficialForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'BARANGAY_CAPTAIN',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await barangayApi.list({ search: search || undefined, limit: 50 });
      setBarangays(res.data);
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
      await barangayApi.create(form);
      showToast('Barangay registered successfully', 'success');
      setShowCreate(false);
      setForm({ code: '', name: '', address: '', contactEmail: '', contactPhone: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openEdit = (b: Barangay) => {
    setEditTarget(b);
    setEditForm({
      name: b.name,
      address: b.address,
      contactEmail: b.contactEmail || '',
      contactPhone: b.contactPhone || '',
    });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await barangayApi.update(editTarget.id, editForm);
      showToast('Barangay profile updated', 'success');
      setEditTarget(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openDetails = async (b: Barangay) => {
    try {
      const details = await barangayApi.getOne(b.id);
      setViewTarget(details);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleToggleStatus = async (b: Barangay) => {
    const next = b.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await barangayApi.updateStatus(b.id, next);
      showToast(`Barangay ${b.name} set to ${next}`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAssignOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    try {
      await barangayApi.assignOfficial(assignTarget.id, officialForm);
      showToast('Official assigned to barangay', 'success');
      setAssignTarget(null);
      setOfficialForm({ firstName: '', lastName: '', email: '', password: '', role: 'BARANGAY_CAPTAIN' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Participating Barangays</h2>
          <p className="text-sm text-slate-500">
            Register official barangays of La Paz, Abra, update profiles, and assign barangay officials.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-4 py-2 text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Register Barangay
        </button>
      </div>

      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by barangay name, code, or address..."
          className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <button
          onClick={load}
          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700"
        >
          Search
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Barangay Name</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3">Residents</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading barangays...
                </td>
              </tr>
            ) : barangays.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No barangays registered yet. Click &ldquo;Register Barangay&rdquo; to add one.
                </td>
              </tr>
            ) : (
              barangays.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{b.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{b.name}</td>
                  <td className="px-4 py-3 text-slate-600">{b.address}</td>
                  <td className="px-4 py-3 text-slate-700">{b._count?.residents ?? 0}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => openDetails(b)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1 text-xs font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                    <button
                      onClick={() => openEdit(b)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1 text-xs font-medium"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => setAssignTarget(b)}
                      className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 px-2.5 py-1 text-xs font-medium"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Assign Official
                    </button>
                    <button
                      onClick={() => handleToggleStatus(b)}
                      className="rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-2.5 py-1 text-xs font-medium"
                    >
                      {b.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Barangay Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Register Official Barangay</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Barangay Code *</label>
                <input
                  required
                  placeholder="e.g. BRGY-001"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Official Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hall Address *</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
                  <input
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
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
                  className="rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-4 py-2 text-sm font-medium"
                >
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Barangay Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Edit Barangay — {editTarget.code}</h3>
            <form onSubmit={handleEdit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Official Name *</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hall Address *</label>
                <input
                  required
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={editForm.contactEmail}
                    onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
                  <input
                    value={editForm.contactPhone}
                    onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-4 py-2 text-sm font-medium"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Barangay Details & Assigned Officials Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{viewTarget.name}</h3>
                <p className="text-xs text-slate-500">Code: {viewTarget.code}</p>
              </div>
              <StatusBadge status={viewTarget.status} />
            </div>
            <div className="text-sm text-slate-700 space-y-1 bg-slate-50 rounded-lg p-3 border border-slate-200">
              <div><strong>Address:</strong> {viewTarget.address}</div>
              <div><strong>Email:</strong> {viewTarget.contactEmail || 'Not set'}</div>
              <div><strong>Phone:</strong> {viewTarget.contactPhone || 'Not set'}</div>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Assigned Barangay Officials</h4>
              {viewTarget.users?.length === 0 ? (
                <p className="text-xs text-slate-500">No officials assigned yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {viewTarget.users.map((u: any) => (
                    <div key={u.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-slate-900">
                          {u.firstName} {u.lastName}
                        </div>
                        <div className="text-slate-500">{u.email}</div>
                      </div>
                      <span className="font-medium text-blue-800">{u.role.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setViewTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Official Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Assign Official — {assignTarget.name}
            </h3>
            <form onSubmit={handleAssignOfficial} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name *</label>
                  <input
                    required
                    value={officialForm.firstName}
                    onChange={(e) => setOfficialForm({ ...officialForm, firstName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name *</label>
                  <input
                    required
                    value={officialForm.lastName}
                    onChange={(e) => setOfficialForm({ ...officialForm, lastName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role *</label>
                <select
                  value={officialForm.role}
                  onChange={(e) => setOfficialForm({ ...officialForm, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="BARANGAY_CAPTAIN">Barangay Captain</option>
                  <option value="BARANGAY_STAFF">Barangay Secretary / Staff</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={officialForm.email}
                  onChange={(e) => setOfficialForm({ ...officialForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Temporary Password * (8+ chars, upper, lower, number)
                </label>
                <input
                  type="password"
                  required
                  value={officialForm.password}
                  onChange={(e) => setOfficialForm({ ...officialForm, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-4 py-2 text-sm font-medium"
                >
                  Assign Official
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

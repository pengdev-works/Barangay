import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse, User } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export function OfficialsPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<User[]>>('/users', { params: { limit: 50 } });
      setUsers(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleStatus = async (u: User) => {
    const next = u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiClient.patch(`/users/${u.id}/status`, { accountStatus: next });
      showToast(`Account ${next.toLowerCase()}`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Officials & User Accounts</h2>
        <p className="text-sm text-slate-500">Manage system users and account statuses.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Barangay</th>
              <th className="px-4 py-3">Status</th>
              {currentUser?.role === 'MUNICIPAL_ADMIN' && <th className="px-4 py-3 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700">
                    {u.role.replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.barangay?.name || 'Municipal'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.accountStatus} />
                  </td>
                  {currentUser?.role === 'MUNICIPAL_ADMIN' && (
                    <td className="px-4 py-3 text-right">
                      {u.id !== currentUser.id && (
                        <button
                          onClick={() => toggleStatus(u)}
                          className="rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium"
                        >
                          {u.accountStatus === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

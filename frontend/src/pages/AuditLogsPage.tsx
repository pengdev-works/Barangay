import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useToast } from '../components/Toast';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
  user?: { firstName: string; lastName: string; role: string } | null;
  barangay?: { name: string } | null;
}

export function AuditLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<ApiResponse<AuditRow[]>>('/audit-logs', { params: { limit: 50 } })
      .then((res) => setLogs(res.data.data))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Audit Logs</h2>
        <p className="text-sm text-slate-500">
          Tamper-evident trail of administrative and sensitive record actions.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Barangay</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No audit entries recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-800">
                    {l.user ? `${l.user.firstName} ${l.user.lastName}` : 'System'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{l.barangay?.name || 'Municipal'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-800">{l.action}</td>
                  <td className="px-4 py-3 text-slate-700">{l.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

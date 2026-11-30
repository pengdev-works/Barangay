import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse, Barangay } from '../@types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

export function ReportsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [barangays, setBarangays] = useState<Barangay[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    barangayId: '',
    startDate: '',
    endDate: '',
    status: '',
  });

  useEffect(() => {
    if (user?.role === 'MUNICIPAL_ADMIN') {
      apiClient
        .get<ApiResponse<Barangay[]>>('/barangays', { params: { limit: 100 } })
        .then((res) => setBarangays(res.data.data))
        .catch(() => {});
    }
  }, [user?.role]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<any[]>>('/reports/summary', {
        params: {
          barangayId: filters.barangayId || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          status: filters.status || undefined,
        },
      });
      setRows(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExportCsv = async () => {
    try {
      const res = await apiClient.get('/reports/export.csv', {
        params: {
          barangayId: filters.barangayId || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          status: filters.status || undefined,
        },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lapaz-bmis-report.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Service & Transaction Reports</h2>
          <p className="text-sm text-slate-500">
            Generate filtered summaries, print official reports, or export CSV.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-3 py-2 text-sm font-medium shadow-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="no-print bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3">
        {user?.role === 'MUNICIPAL_ADMIN' && (
          <select
            value={filters.barangayId}
            onChange={(e) => setFilters({ ...filters, barangayId: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Barangays</option>
            {barangays.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="APPROVED">Approved</option>
          <option value="READY_FOR_RELEASE">Ready for Release</option>
          <option value="RELEASED">Released</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <button
          onClick={load}
          className="rounded-lg bg-slate-800 text-white px-4 py-2 text-sm font-medium"
        >
          Apply Filters
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Ref No.</th>
              <th className="px-4 py-3">Barangay</th>
              <th className="px-4 py-3">Document Type</th>
              <th className="px-4 py-3">Fee</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading report...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No matching records found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.referenceNumber}>
                  <td className="px-4 py-3 font-mono text-xs">{r.referenceNumber}</td>
                  <td className="px-4 py-3">{r.barangay?.name}</td>
                  <td className="px-4 py-3">{r.documentType?.name}</td>
                  <td className="px-4 py-3">₱{Number(r.documentType?.fee ?? 0).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

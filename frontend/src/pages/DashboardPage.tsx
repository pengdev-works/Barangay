import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  FileText,
  Home,
  Users,
  AlertCircle,
  ShieldAlert,
  ArrowRight,
  Megaphone,
  UserCheck,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'blue',
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'blue' | 'amber' | 'emerald' | 'slate';
}) {
  const accentMap = {
    blue: 'bg-blue-50 text-blue-800',
    amber: 'bg-amber-50 text-amber-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    slate: 'bg-slate-100 text-slate-700',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 flex items-center justify-between shadow-xs hover:shadow-md transition-shadow">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value.toLocaleString()}</p>
      </div>
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${accentMap[accent]}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const endpoint =
        user.role === 'MUNICIPAL_ADMIN'
          ? '/dashboard/municipal'
          : user.role === 'RESIDENT'
            ? '/dashboard/resident'
            : '/dashboard/barangay';
      const res = await apiClient.get<ApiResponse<any>>(endpoint, {
        params: {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setData(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  if (!user) return null;

  const maxStatusCount = Math.max(
    1,
    ...(data?.requestsByStatus?.map((s: { count: number }) => s.count) ?? [1])
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0c2240] to-[#163b6b] text-white rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm border-b-4 border-amber-400">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-white">
              Welcome, {user.firstName} {user.lastName}
            </h2>
            <StatusBadge status={user.accountStatus} />
          </div>
          <p className="text-sm text-blue-100 mt-1">
            {user.role === 'MUNICIPAL_ADMIN'
              ? 'Municipal Administration Overview — Municipality of La Paz, Abra'
              : user.barangay
                ? `${user.barangay.name} (${user.barangay.code}) — Barangay Portal`
                : 'La Paz BMIS'}
          </p>
        </div>

        {user.role !== 'RESIDENT' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              className="rounded-lg border border-white/20 px-3 py-1.5 text-xs bg-white text-slate-800"
            />
            <span className="text-xs text-blue-200">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
              className="rounded-lg border border-white/20 px-3 py-1.5 text-xs bg-white text-slate-800"
            />
            <button
              onClick={load}
              className="rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 px-3.5 py-1.5 text-xs font-semibold"
            >
              Apply Filter
            </button>
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  setTimeout(load, 0);
                }}
                className="rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Unverified Resident Alert */}
      {user.role === 'RESIDENT' && user.resident?.verificationStatus !== 'VERIFIED' && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Account Verification {user.resident?.verificationStatus ?? 'PENDING'}:</strong>{' '}
            Your barangay secretary or captain must verify your residency before you can submit
            certificate requests or complaints. You can review your details in{' '}
            <Link to="/profile" className="underline font-medium">
              My Account
            </Link>
            .
          </div>
        </div>
      )}

      {loading || !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading dashboard statistics...
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          {user.role === 'MUNICIPAL_ADMIN' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Active Barangays" value={data.summary.activeBarangays} icon={Building2} />
              <StatCard label="Total Residents" value={data.summary.totalResidents} icon={Users} accent="emerald" />
              <StatCard label="Total Households" value={data.summary.totalHouseholds} icon={Home} accent="slate" />
              <StatCard label="Pending Requests" value={data.summary.pendingRequests} icon={FileText} accent="amber" />
            </div>
          )}

          {(user.role === 'BARANGAY_CAPTAIN' || user.role === 'BARANGAY_STAFF') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard label="Active Residents" value={data.summary.totalResidents} icon={Users} />
              <StatCard
                label="Pending Verifications"
                value={data.summary.pendingVerifications}
                icon={UserCheck}
                accent="amber"
              />
              <StatCard label="Active Households" value={data.summary.totalHouseholds} icon={Home} accent="emerald" />
              <StatCard label="Pending Requests" value={data.summary.pendingRequests} icon={FileText} accent="amber" />
              <StatCard label="Open Complaints" value={data.summary.openComplaints} icon={AlertCircle} accent="slate" />
              <StatCard label="Active Blotters" value={data.summary.openBlotters} icon={ShieldAlert} accent="slate" />
            </div>
          )}

          {user.role === 'RESIDENT' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="My Requests" value={data.summary.totalRequests} icon={FileText} />
              <StatCard label="In-Progress Requests" value={data.summary.pendingRequests} icon={AlertCircle} accent="amber" />
              <StatCard label="My Complaints" value={data.summary.totalComplaints} icon={ShieldAlert} accent="slate" />
              <StatCard label="Unread Notifications" value={data.summary.unreadNotifications} icon={Megaphone} accent="emerald" />
            </div>
          )}

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Quick Actions</h3>
            <div className="flex flex-wrap gap-2.5">
              {user.role === 'MUNICIPAL_ADMIN' && (
                <>
                  <Link
                    to="/barangays"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-3.5 py-2 text-xs font-medium"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Register / Manage Barangays
                  </Link>
                  <Link
                    to="/officials"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Manage Officials
                  </Link>
                  <Link
                    to="/announcements"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Publish Municipal Advisory
                  </Link>
                  <Link
                    to="/reports"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Municipality Reports
                  </Link>
                </>
              )}
              {(user.role === 'BARANGAY_CAPTAIN' || user.role === 'BARANGAY_STAFF') && (
                <>
                  <Link
                    to="/residents"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-3.5 py-2 text-xs font-medium"
                  >
                    Verify / Add Residents
                  </Link>
                  <Link
                    to="/requests"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Process Certificate Requests
                  </Link>
                  <Link
                    to="/households"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Manage Households
                  </Link>
                  <Link
                    to="/blotter"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Blotter Records
                  </Link>
                </>
              )}
              {user.role === 'RESIDENT' && (
                <>
                  <Link
                    to="/requests"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white px-3.5 py-2 text-xs font-medium"
                  >
                    Request Certificate / Clearance
                  </Link>
                  <Link
                    to="/complaints"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    Submit Complaint
                  </Link>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-medium"
                  >
                    My Profile
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Admin / Barangay Charts & Recent Activity */}
          {user.role !== 'RESIDENT' ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <h3 className="text-base font-semibold text-slate-900 mb-4">
                    Certificate Requests by Status
                  </h3>
                  {data.requestsByStatus?.length === 0 ? (
                    <p className="text-sm text-slate-500">No request activity for this period.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.requestsByStatus.map((item: { status: string; count: number }) => (
                        <div key={item.status} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium text-slate-700">
                            <span>{item.status.replace(/_/g, ' ')}</span>
                            <span>{item.count}</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2.5">
                            <div
                              className="bg-blue-700 h-2.5 rounded-full transition-all"
                              style={{ width: `${Math.round((item.count / maxStatusCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-semibold text-slate-900">Recent Transactions</h3>
                    <Link
                      to={user.role === 'MUNICIPAL_ADMIN' ? '/reports' : '/requests'}
                      className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1"
                    >
                      View all <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                  {data.recentRequests?.length === 0 ? (
                    <p className="text-sm text-slate-500">No recent requests.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {data.recentRequests.map((r: any) => (
                        <div key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate">
                              {r.documentType.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {r.referenceNumber}
                              {r.barangay ? ` • ${r.barangay.name}` : ''}
                              {r.resident ? ` • ${r.resident.firstName} ${r.resident.lastName}` : ''}
                            </div>
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Municipal Admin: Participating Barangays Breakdown */}
              {user.role === 'MUNICIPAL_ADMIN' && (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-900">
                      Participating Barangays Overview
                    </h3>
                    <Link to="/barangays" className="text-xs font-medium text-blue-700 hover:underline">
                      Manage Barangays
                    </Link>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Code</th>
                          <th className="px-6 py-3">Barangay</th>
                          <th className="px-6 py-3">Residents</th>
                          <th className="px-6 py-3">Households</th>
                          <th className="px-6 py-3">Certificate Requests</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.barangayStats?.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-6 text-center text-slate-500">
                              No active barangays registered yet.
                            </td>
                          </tr>
                        ) : (
                          data.barangayStats?.map((b: any) => (
                            <tr key={b.id} className="hover:bg-slate-50">
                              <td className="px-6 py-3 font-mono text-xs text-slate-600">{b.code}</td>
                              <td className="px-6 py-3 font-medium text-slate-900">{b.name}</td>
                              <td className="px-6 py-3 text-slate-700">{b._count?.residents ?? 0}</td>
                              <td className="px-6 py-3 text-slate-700">{b._count?.households ?? 0}</td>
                              <td className="px-6 py-3 text-slate-700">{b._count?.certificateRequests ?? 0}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Resident Recent Announcements */
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">Latest Announcements</h3>
                <Link to="/announcements" className="text-xs font-medium text-blue-700 hover:underline">
                  View all
                </Link>
              </div>
              {data.announcements?.length === 0 ? (
                <p className="text-sm text-slate-500">No announcements published yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.announcements.map((a: any) => (
                    <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{a.title}</div>
                        <div className="text-xs text-slate-500">
                          {a.scope === 'MUNICIPAL' ? 'Municipal Advisory' : 'Barangay Advisory'} •{' '}
                          {a.category}
                        </div>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(a.publishedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

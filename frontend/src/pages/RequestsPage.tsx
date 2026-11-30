import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Plus,
  Printer,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';
import { PrintableCertificate } from '../templates/PrintableCertificate';

interface RequestRow {
  id: string;
  referenceNumber: string;
  purpose: string;
  status: string;
  remarks?: string | null;
  orNumber?: string | null;
  createdAt: string;
  documentType: { id: string; name: string; code: string; fee: string | number; templateKey: string };
  resident: { id: string; firstName: string; lastName: string; residentCode: string };
}

interface VerifiedResidentOption {
  id: string;
  residentCode: string;
  firstName: string;
  lastName: string;
  verificationStatus: string;
}

const WORKFLOW_STEPS = [
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'READY_FOR_RELEASE', label: 'Ready for Release' },
  { key: 'RELEASED', label: 'Released' },
];

function getStepIndex(status: string): number {
  if (status === 'PREPARED') return 2;
  const idx = WORKFLOW_STEPS.findIndex((s) => s.key === status);
  return idx;
}

export function RequestsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [docTypes, setDocTypes] = useState<{ id: string; name: string; fee: string | number }[]>([]);
  const [verifiedResidents, setVerifiedResidents] = useState<VerifiedResidentOption[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ residentId: '', documentTypeId: '', purpose: '' });

  const [printData, setPrintData] = useState<any>(null);
  const [detailData, setDetailData] = useState<any>(null);

  const [decisionTarget, setDecisionTarget] = useState<{
    id: string;
    referenceNumber: string;
    decision: 'REJECTED' | 'CORRECTION_REQUIRED';
  } | null>(null);
  const [decisionRemarks, setDecisionRemarks] = useState('');

  const [releaseTarget, setReleaseTarget] = useState<RequestRow | null>(null);
  const [releaseForm, setReleaseForm] = useState({ orNumber: '', remarks: '' });

  const isOfficial = user?.role === 'BARANGAY_CAPTAIN' || user?.role === 'BARANGAY_STAFF';
  const isCaptain = user?.role === 'BARANGAY_CAPTAIN';

  const load = async () => {
    setLoading(true);
    try {
      const reqs: Promise<any>[] = [
        apiClient.get<ApiResponse<RequestRow[]>>('/requests', {
          params: { limit: 50, status: statusFilter || undefined },
        }),
        apiClient.get<ApiResponse<{ id: string; name: string; fee: string | number }[]>>('/document-types'),
      ];
      if (isOfficial) {
        reqs.push(
          apiClient.get<ApiResponse<VerifiedResidentOption[]>>('/residents', {
            params: { limit: 100, verificationStatus: 'VERIFIED' },
          })
        );
      }
      const [reqRes, docRes, resRes] = await Promise.all(reqs);
      setRequests(reqRes.data.data);
      setDocTypes(docRes.data.data);
      if (resRes) {
        setVerifiedResidents(resRes.data.data);
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/requests', {
        documentTypeId: newForm.documentTypeId,
        purpose: newForm.purpose,
        ...(isOfficial ? { residentId: newForm.residentId } : {}),
      });
      showToast('Certificate request submitted', 'success');
      setShowNew(false);
      setNewForm({ residentId: '', documentTypeId: '', purpose: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const runAction = async (id: string, endpoint: string, body: Record<string, unknown> = {}) => {
    try {
      await apiClient.patch(`/requests/${id}/${endpoint}`, body);
      showToast('Request status updated', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionTarget) return;
    await runAction(decisionTarget.id, 'decision', {
      decision: decisionTarget.decision,
      remarks: decisionRemarks || undefined,
    });
    setDecisionTarget(null);
    setDecisionRemarks('');
  };

  const handleReleaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseTarget) return;
    await runAction(releaseTarget.id, 'release', {
      orNumber: releaseForm.orNumber || undefined,
      remarks: releaseForm.remarks || undefined,
    });
    setReleaseTarget(null);
    setReleaseForm({ orNumber: '', remarks: '' });
  };

  const openPrint = async (id: string) => {
    try {
      const res = await apiClient.get<ApiResponse<any>>(`/requests/${id}`);
      setPrintData(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const openDetails = async (id: string) => {
    try {
      const res = await apiClient.get<ApiResponse<any>>(`/requests/${id}`);
      setDetailData(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (printData) {
    return (
      <div className="space-y-4">
        <div className="no-print flex justify-between items-center">
          <button
            onClick={() => setPrintData(null)}
            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium"
          >
            Back to Requests
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
        <PrintableCertificate request={printData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Certificate & Clearance Requests</h2>
          <p className="text-sm text-slate-500">
            Track requests from submission, review, captain approval, preparation, and release.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="CORRECTION_REQUIRED">Correction Required</option>
            <option value="APPROVED">Approved</option>
            <option value="READY_FOR_RELEASE">Ready for Release</option>
            <option value="RELEASED">Released</option>
            <option value="REJECTED">Rejected</option>
          </select>
          {(user?.role === 'RESIDENT' || isOfficial) && (
            <button
              onClick={() => setShowNew(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              {isOfficial ? 'New Walk-in Request' : 'Request Document'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Reference No.</th>
              <th className="px-4 py-3">Document Type</th>
              <th className="px-4 py-3">Resident</th>
              <th className="px-4 py-3">Purpose</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Workflow Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading requests...
                </td>
              </tr>
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No requests found.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    <div>{r.referenceNumber}</div>
                    {r.orNumber && (
                      <div className="text-[11px] text-slate-400">OR# {r.orNumber}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.documentType.name}
                    <div className="text-xs font-normal text-slate-500">
                      ₱{Number(r.documentType.fee).toFixed(2)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {r.resident.firstName} {r.resident.lastName}
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{r.purpose}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => openDetails(r.id)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <Eye className="w-3 h-3" />
                      Timeline
                    </button>

                    {isOfficial &&
                      (r.status === 'SUBMITTED' || r.status === 'CORRECTION_REQUIRED') && (
                        <button
                          onClick={() => runAction(r.id, 'review')}
                          className="rounded bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          Review
                        </button>
                      )}

                    {isCaptain && (r.status === 'UNDER_REVIEW' || r.status === 'SUBMITTED') && (
                      <>
                        <button
                          onClick={() => runAction(r.id, 'decision', { decision: 'APPROVED' })}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            setDecisionTarget({
                              id: r.id,
                              referenceNumber: r.referenceNumber,
                              decision: 'CORRECTION_REQUIRED',
                            });
                            setDecisionRemarks('');
                          }}
                          className="inline-flex items-center gap-1 rounded bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Return
                        </button>
                        <button
                          onClick={() => {
                            setDecisionTarget({
                              id: r.id,
                              referenceNumber: r.referenceNumber,
                              decision: 'REJECTED',
                            });
                            setDecisionRemarks('');
                          }}
                          className="inline-flex items-center gap-1 rounded bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 text-xs font-medium"
                        >
                          <XCircle className="w-3 h-3" />
                          Reject
                        </button>
                      </>
                    )}

                    {user?.role === 'BARANGAY_STAFF' && r.status === 'UNDER_REVIEW' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                        <Clock className="w-3 h-3" />
                        Awaiting Captain Approval
                      </span>
                    )}

                    {isOfficial && (r.status === 'APPROVED' || r.status === 'PREPARED') && (
                      <button
                        onClick={() =>
                          runAction(r.id, 'prepare', { status: 'READY_FOR_RELEASE' })
                        }
                        className="rounded bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 text-xs font-medium"
                      >
                        Mark Ready
                      </button>
                    )}

                    {isOfficial && r.status === 'READY_FOR_RELEASE' && (
                      <button
                        onClick={() => {
                          setReleaseTarget(r);
                          setReleaseForm({ orNumber: r.orNumber || '', remarks: '' });
                        }}
                        className="inline-flex items-center gap-1 rounded bg-[#0f294a] hover:bg-[#163b6b] text-white px-2.5 py-1 text-xs font-medium"
                      >
                        <FileCheck2 className="w-3 h-3" />
                        Release
                      </button>
                    )}

                    {isOfficial &&
                      ['APPROVED', 'PREPARED', 'READY_FOR_RELEASE', 'RELEASED'].includes(
                        r.status
                      ) && (
                        <button
                          onClick={() => openPrint(r.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          <Printer className="w-3 h-3" />
                          Print
                        </button>
                      )}

                    {user?.role === 'RESIDENT' && r.status === 'READY_FOR_RELEASE' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                        Ready for Pickup
                      </span>
                    )}

                    {user?.role === 'RESIDENT' && r.status === 'RELEASED' && (
                      <button
                        onClick={() => openPrint(r.id)}
                        className="inline-flex items-center gap-1 rounded bg-[#0f294a] hover:bg-[#163b6b] text-white px-2.5 py-1 text-xs font-medium"
                      >
                        <Printer className="w-3 h-3" />
                        View Certificate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Request Document Modal */}
      {showNew && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">
              {isOfficial ? 'Create Walk-in Certificate Request' : 'Request Official Document'}
            </h3>
            <form onSubmit={handleSubmitRequest} className="space-y-3">
              {isOfficial && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Verified Resident *
                  </label>
                  <select
                    required
                    value={newForm.residentId}
                    onChange={(e) => setNewForm({ ...newForm, residentId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select verified resident...</option>
                    {verifiedResidents.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.lastName}, {res.firstName} ({res.residentCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Document Type *
                </label>
                <select
                  required
                  value={newForm.documentTypeId}
                  onChange={(e) => setNewForm({ ...newForm, documentTypeId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select document...</option>
                  {docTypes.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (₱{Number(d.fee).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Purpose *</label>
                <textarea
                  required
                  rows={3}
                  value={newForm.purpose}
                  onChange={(e) => setNewForm({ ...newForm, purpose: e.target.value })}
                  placeholder="e.g. Employment requirement, scholarship application..."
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
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Captain Decision Remarks Modal */}
      {decisionTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">
              {decisionTarget.decision === 'REJECTED'
                ? 'Reject Certificate Request'
                : 'Return Request for Correction'}
            </h3>
            <p className="text-xs font-mono text-slate-500">{decisionTarget.referenceNumber}</p>
            <form onSubmit={handleDecisionSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Remarks / Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  value={decisionRemarks}
                  onChange={(e) => setDecisionRemarks(e.target.value)}
                  placeholder="Provide reason for the resident and staff..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDecisionTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`rounded-lg text-white px-4 py-2 text-sm font-medium ${
                    decisionTarget.decision === 'REJECTED'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Release & OR# Modal */}
      {releaseTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Release Document</h3>
            <p className="text-xs text-slate-500">
              {releaseTarget.documentType.name} for{' '}
              <span className="font-semibold text-slate-800">
                {releaseTarget.resident.firstName} {releaseTarget.resident.lastName}
              </span>{' '}
              ({releaseTarget.referenceNumber})
            </p>
            <form onSubmit={handleReleaseSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Official Receipt No. (OR#)
                </label>
                <input
                  value={releaseForm.orNumber}
                  onChange={(e) => setReleaseForm({ ...releaseForm, orNumber: e.target.value })}
                  placeholder="Optional (e.g. OR-2026-00123)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Release Remarks
                </label>
                <input
                  value={releaseForm.remarks}
                  onChange={(e) => setReleaseForm({ ...releaseForm, remarks: e.target.value })}
                  placeholder="e.g. Claimed personally by resident"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReleaseTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  Confirm Release
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Timeline & Details Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {detailData.documentType.name}
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {detailData.referenceNumber}
                  {detailData.orNumber ? ` • OR# ${detailData.orNumber}` : ''}
                </p>
              </div>
              <StatusBadge status={detailData.status} />
            </div>

            {/* 5-Step Progress Tracker */}
            {detailData.status !== 'REJECTED' && detailData.status !== 'CORRECTION_REQUIRED' && (
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2 pt-1">
                {WORKFLOW_STEPS.map((step, i) => {
                  const activeIdx = getStepIndex(detailData.status);
                  const reached = activeIdx >= i;
                  return (
                    <div key={step.key} className="text-center space-y-1">
                      <div
                        className={`h-2 rounded-full transition-colors ${
                          reached ? 'bg-[#0f294a]' : 'bg-slate-200'
                        }`}
                      />
                      <div
                        className={`text-[10px] sm:text-[11px] leading-tight font-medium ${
                          reached ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {step.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-lg p-3 border border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Resident</div>
                <div className="font-medium text-slate-900">
                  {detailData.resident.firstName} {detailData.resident.lastName}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Purpose</div>
                <div className="font-medium text-slate-900">{detailData.purpose}</div>
              </div>
              {detailData.remarks && (
                <div className="sm:col-span-2">
                  <div className="text-xs text-slate-500">Latest Remarks</div>
                  <div className="text-slate-800">{detailData.remarks}</div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Transaction History
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-56 overflow-y-auto">
                {detailData.statusHistory?.map((h: any) => (
                  <div key={h.id} className="px-3 py-2.5 text-xs flex items-start justify-between gap-3">
                    <div>
                      <span className="font-semibold text-slate-900">
                        {h.toStatus.replace(/_/g, ' ')}
                      </span>
                      {h.remarks && <p className="text-slate-600 mt-0.5">{h.remarks}</p>}
                      <p className="text-slate-400 mt-0.5">
                        By {h.changedBy.firstName} {h.changedBy.lastName} (
                        {h.changedBy.role.replace(/_/g, ' ')})
                      </p>
                    </div>
                    <span className="text-slate-400 shrink-0">
                      {new Date(h.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {(isOfficial &&
                ['APPROVED', 'PREPARED', 'READY_FOR_RELEASE', 'RELEASED'].includes(
                  detailData.status
                )) ||
              (user?.role === 'RESIDENT' && detailData.status === 'RELEASED') ? (
                <button
                  onClick={() => {
                    const data = detailData;
                    setDetailData(null);
                    setPrintData(data);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium"
                >
                  <Printer className="w-4 h-4" />
                  View / Print Certificate
                </button>
              ) : null}
              <button
                onClick={() => setDetailData(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

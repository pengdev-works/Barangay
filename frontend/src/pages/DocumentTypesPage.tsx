import React, { useEffect, useRef, useState } from 'react';
import { FileText, Plus, Trash2, Upload } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useToast } from '../components/Toast';
import { StatusBadge } from '../components/StatusBadge';

interface DocType {
  id: string;
  code: string;
  name: string;
  description?: string;
  fee: string | number;
  templateKey: string;
  templatePdfUrl?: string | null;
  requirements?: string;
  isActive: boolean;
}

export function DocumentTypesPage() {
  const { showToast } = useToast();
  const [types, setTypes] = useState<DocType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetDocIdRef = useRef<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    fee: '50',
    templateKey: 'GENERIC_CERTIFICATE',
    requirements: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<DocType[]>>('/document-types');
      setTypes(res.data.data);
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
      await apiClient.post('/document-types', { ...form, fee: Number(form.fee) });
      showToast('Document type added', 'success');
      setShowCreate(false);
      setForm({ code: '', name: '', description: '', fee: '50', templateKey: 'GENERIC_CERTIFICATE', requirements: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleActive = async (d: DocType) => {
    try {
      await apiClient.patch(`/document-types/${d.id}`, { isActive: !d.isActive });
      showToast('Document type updated', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const triggerPdfUpload = (id: string) => {
    targetDocIdRef.current = id;
    fileInputRef.current?.click();
  };

  const handlePdfSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const id = targetDocIdRef.current;
    if (!file || !id) return;
    if (file.type !== 'application/pdf') {
      showToast('Please upload a valid PDF file (.pdf)', 'error');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('PDF file must be under 3 MB', 'error');
      return;
    }
    setUploadingId(id);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await apiClient.patch(`/document-types/${id}`, {
          templatePdfUrl: reader.result as string,
        });
        showToast('Official PDF template uploaded', 'success');
        load();
      } catch (err) {
        showToast(getErrorMessage(err), 'error');
      } finally {
        setUploadingId(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePdf = async (id: string) => {
    setUploadingId(id);
    try {
      await apiClient.patch(`/document-types/${id}`, { templatePdfUrl: null });
      showToast('PDF template removed', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Configurable Document Types</h2>
          <p className="text-sm text-slate-500">Manage clearances, certificates, fees, and requirements.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Document Type
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handlePdfSelected}
        className="hidden"
      />

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Fee (PHP)</th>
              <th className="px-4 py-3">PDF Template</th>
              <th className="px-4 py-3">Requirements</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading...
                </td>
              </tr>
            ) : (
              types.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{d.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{d.name}</td>
                  <td className="px-4 py-3 text-slate-700">₱{Number(d.fee).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    {d.templatePdfUrl ? (
                      <div className="inline-flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          <FileText className="w-3 h-3" />
                          PDF Uploaded
                        </span>
                        <button
                          type="button"
                          disabled={uploadingId === d.id}
                          onClick={() => handleRemovePdf(d.id)}
                          title="Remove PDF template"
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Built-in Layout</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{d.requirements || 'None'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={uploadingId === d.id}
                      onClick={() => triggerPdfUpload(d.id)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium bg-white hover:bg-slate-50 text-slate-700"
                    >
                      <Upload className="w-3 h-3" />
                      {uploadingId === d.id
                        ? 'Uploading...'
                        : d.templatePdfUrl
                          ? 'Replace PDF'
                          : 'Upload PDF'}
                    </button>
                    <button
                      onClick={() => toggleActive(d)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium bg-white hover:bg-slate-50"
                    >
                      {d.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">New Document Type</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
                <input
                  required
                  placeholder="e.g. BUS_CLEARANCE"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Document Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Fee (PHP)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.fee}
                    onChange={(e) => setForm({ ...form, fee: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Template</label>
                  <select
                    value={form.templateKey}
                    onChange={(e) => setForm({ ...form, templateKey: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="BARANGAY_CLEARANCE">Barangay Clearance</option>
                    <option value="CERTIFICATE_OF_RESIDENCY">Certificate of Residency</option>
                    <option value="CERTIFICATE_OF_INDIGENCY">Certificate of Indigency</option>
                    <option value="GENERIC_CERTIFICATE">Generic Certificate</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Requirements</label>
                <input
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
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
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

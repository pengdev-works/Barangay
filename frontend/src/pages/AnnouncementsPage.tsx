import React, { useEffect, useState } from 'react';
import { Megaphone, Plus } from 'lucide-react';
import { apiClient, getErrorMessage } from '../api/client';
import { ApiResponse } from '../@types';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';

interface AnnouncementRow {
  id: string;
  scope: 'MUNICIPAL' | 'BARANGAY';
  title: string;
  content: string;
  category: string;
  publishedAt: string;
  barangay?: { name: string } | null;
  author: { firstName: string; lastName: string };
}

export function AnnouncementsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'ADVISORY', content: '' });

  const canPublish =
    user?.role === 'MUNICIPAL_ADMIN' ||
    user?.role === 'BARANGAY_CAPTAIN' ||
    user?.role === 'BARANGAY_STAFF';

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<AnnouncementRow[]>>('/announcements');
      setItems(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/announcements', { ...form, isPublished: true });
      showToast('Announcement published', 'success');
      setShowNew(false);
      setForm({ title: '', category: 'ADVISORY', content: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Announcements & Advisories</h2>
          <p className="text-sm text-slate-500">Municipal and barangay-level community updates.</p>
        </div>
        {canPublish && (
          <button
            onClick={() => setShowNew(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] hover:bg-[#163b6b] text-white px-4 py-2 text-sm font-medium shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Publish Announcement
          </button>
        )}
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            Loading announcements...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            No announcements published yet.
          </div>
        ) : (
          items.map((a) => (
            <article key={a.id} className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-blue-700" />
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      a.scope === 'MUNICIPAL'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {a.scope === 'MUNICIPAL' ? 'Municipal-Wide' : a.barangay?.name || 'Barangay'}
                  </span>
                  <span className="text-xs text-slate-500">{a.category}</span>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(a.publishedAt).toLocaleDateString()}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
              <p className="text-sm text-slate-700 whitespace-pre-line">{a.content}</p>
              <div className="text-xs text-slate-500 pt-1">
                Posted by {a.author.firstName} {a.author.lastName}
              </div>
            </article>
          ))
        )}
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border-t-4 border-amber-400 animate-scale-in">
            <h3 className="text-lg font-bold text-slate-900">Publish Announcement</h3>
            <form onSubmit={handlePublish} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                <input
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Content *</label>
                <textarea
                  required
                  rows={4}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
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
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { BookOpen, CreditCard, Download, Megaphone, Plus, Star, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export function AdminPaymentsSection() {
  const [data, setData] = useState({ payments: [], refunds: [] });

  const load = async () => {
    const res = await apiFetch('/api/admin/payments');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const decideRefund = async (id, status) => {
    await apiFetch(`/api/admin/refunds/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
  };

  const exportCsv = () => {
    const rows = [
      ['ID', 'User', 'Email', 'Gateway', 'Country', 'Currency', 'Amount', 'Purpose', 'Status', 'Created'],
      ...data.payments.map((p) => [
        p.id,
        p.user_name || '',
        p.user_email || '',
        p.gateway,
        p.country,
        p.currency,
        p.amount,
        p.purpose,
        p.status,
        p.created_at
      ])
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stackbridge-financial-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-700" />
            <span>Payment & Refund Management</span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Razorpay (INR) & Stripe (USD) verified transactions. Gateway statuses are read-only; admins manage refunds and reconciliation.
          </p>
        </div>
        <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold">
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV Report</span>
        </button>
      </div>

      {data.refunds.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Refund Requests ({data.refunds.length})</h3>
          {data.refunds.map((rf) => (
            <div key={rf.id} className="p-3 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{rf.user_name} ({rf.purpose} · {rf.currency} {rf.amount})</p>
                <p className="text-slate-600">{rf.reason} · Status: <strong>{rf.status}</strong></p>
              </div>
              {rf.status === 'submitted' && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => decideRefund(rf.id, 'approved')} className="px-3 py-1 rounded bg-teal-700 text-white font-semibold">Approve</button>
                  <button type="button" onClick={() => decideRefund(rf.id, 'rejected')} className="px-3 py-1 rounded border border-red-200 text-red-600 font-semibold">Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs">
        <h3 className="text-sm font-bold text-slate-900">Gateway Transactions ({data.payments.length})</h3>
        {data.payments.length === 0 ? (
          <p className="text-slate-500">No transactions yet.</p>
        ) : (
          data.payments.map((p) => (
            <div key={p.id} className="p-3 rounded border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900">{p.user_name || 'Guest'} — {p.purpose}</p>
                <p className="text-slate-500">{p.gateway.toUpperCase()} ({p.gateway_payment_id}) · {new Date(p.created_at).toLocaleString()}</p>
              </div>
              <span className="font-bold text-slate-900">{p.currency} {p.amount} ({p.status})</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminReviewsSection() {
  const [reviews, setReviews] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/reviews');
    setReviews(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id, payload) => {
    await apiFetch(`/api/admin/reviews/${id}/moderate`, { method: 'PATCH', body: JSON.stringify(payload) });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Star className="w-5 h-5 text-blue-700" />
          <span>Reviews & Ratings Moderation</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Moderate flagged reviews and consultant replies. Admins cannot create fake reviews or alter genuine scores.
        </p>
      </div>

      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{r.client_name} → {r.consultant_name} ({r.rating}★)</span>
              <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{r.moderation_status || 'approved'}</span>
            </div>
            <p className="text-slate-700">{r.comment}</p>
            {r.consultant_reply && (
              <p className="text-slate-600 bg-slate-50 p-2 rounded border">
                <strong>Consultant Reply ({r.reply_status}):</strong> {r.consultant_reply}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => moderate(r.id, { moderationStatus: 'approved' })} className="px-3 py-1 rounded bg-teal-700 text-white font-semibold">Approve</button>
              <button type="button" onClick={() => moderate(r.id, { moderationStatus: 'flagged', flagReason: 'Under review' })} className="px-3 py-1 rounded border border-amber-300 text-amber-800 font-semibold">Flag</button>
              <button type="button" onClick={() => moderate(r.id, { moderationStatus: 'removed' })} className="px-3 py-1 rounded border border-red-200 text-red-700 font-semibold">Remove</button>
              {r.consultant_reply && r.reply_status === 'pending_moderation' && (
                <button type="button" onClick={() => moderate(r.id, { approveReply: true })} className="px-3 py-1 rounded bg-blue-700 text-white font-semibold">
                  Approve Consultant Reply
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCaseStudiesSection({ onRefreshOverview }) {
  const [data, setData] = useState({ items: [], comments: [] });
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Architecture', summary: '', content: '', metrics: '99.9% uptime, 3x faster API' });

  const load = async () => {
    const res = await apiFetch('/api/admin/case-studies');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const createStudy = async (e) => {
    e.preventDefault();
    await apiFetch('/api/case-studies', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        metrics: form.metrics.split(',').map((s) => s.trim()).filter(Boolean)
      })
    });
    setShowAdd(false);
    setForm({ title: '', category: 'Architecture', summary: '', content: '', metrics: '' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const togglePublish = async (cs) => {
    await apiFetch(`/api/admin/case-studies/${cs.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: cs.status === 'published' ? 'unpublished' : 'published' })
    });
    await load();
  };

  const removeComment = async (id) => {
    await apiFetch(`/api/admin/case-study-comments/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-700" />
            <span>Case Studies & Blog CMS</span>
          </h2>
        </div>
        <button type="button" onClick={() => setShowAdd(!showAdd)} className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">
          <Plus className="w-4 h-4" /> Publish Case Study
        </button>
      </div>

      {showAdd && (
        <form onSubmit={createStudy} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
          <input type="text" required placeholder="Case Study Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <input type="text" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <input type="text" required placeholder="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <textarea rows={3} required placeholder="Full Content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">Publish</button>
        </form>
      )}

      <div className="space-y-2.5 text-xs">
        {data.items.map((cs) => (
          <div key={cs.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 text-sm">{cs.title}</p>
              <p className="text-slate-600">{cs.category} · Status: <strong>{cs.status || 'published'}</strong></p>
            </div>
            <button type="button" onClick={() => togglePublish(cs)} className="px-3 py-1 rounded border font-semibold">
              {cs.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
          </div>
        ))}
      </div>

      {data.comments.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Comment Moderation</h3>
          {data.comments.map((cm) => (
            <div key={cm.id} className="p-2.5 rounded border border-slate-200 flex items-center justify-between gap-2">
              <span><strong>{cm.author_name}</strong> on {cm.case_study_title}: {cm.body}</span>
              <button type="button" onClick={() => removeComment(cm.id)} className="text-red-600 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminBannersSection() {
  const [banners, setBanners] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const res = await apiFetch('/api/admin/overview');
    setBanners(res.banners || []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveBanner = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/admin/banners`, {
      method: 'POST',
      body: JSON.stringify(editing)
    });
    setEditing(null);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blue-700" />
            <span>Banner Advertisement Spaces (3 Slots)</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ slotKey: 'home_mid_banner', title: '', subtitle: '', ctaText: 'Learn More', ctaUrl: '/', sponsorName: '', badgeLabel: 'Sponsored', active: true })}
          className="px-3.5 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold"
        >
          Add / Edit Banner
        </button>
      </div>

      {editing && (
        <form onSubmit={saveBanner} className="bg-white border border-blue-700 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input type="text" required placeholder="Slot Key" value={editing.slotKey} onChange={(e) => setEditing({ ...editing, slotKey: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="text" required placeholder="Sponsor Name" value={editing.sponsorName} onChange={(e) => setEditing({ ...editing, sponsorName: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="text" required placeholder="Title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="sm:col-span-2 px-3 py-2 border rounded-md" />
          <input type="text" placeholder="Subtitle" value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className="sm:col-span-2 px-3 py-2 border rounded-md" />
          <input type="text" placeholder="CTA Text" value={editing.ctaText} onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="text" placeholder="Destination URL" value={editing.ctaUrl} onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })} className="px-3 py-2 border rounded-md" />
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" className="px-4 py-2 rounded bg-blue-700 text-white font-semibold">Save Banner</button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded border font-semibold">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="font-bold text-blue-700">{b.slot_key}</span>
              <span className="font-semibold">{b.active ? 'Active' : 'Inactive'}</span>
            </div>
            <p className="font-bold text-slate-900 text-sm">{b.title}</p>
            <p className="text-slate-600">{b.subtitle}</p>
            <p className="text-slate-500">Impressions: <strong>{b.impressions}</strong> · Clicks: <strong>{b.clicks}</strong></p>
            <button
              type="button"
              onClick={() => setEditing({ slotKey: b.slot_key, title: b.title, subtitle: b.subtitle, ctaText: b.cta_text, ctaUrl: b.cta_url, sponsorName: b.sponsor_name, badgeLabel: b.badge_label, active: Boolean(b.active) })}
              className="px-3 py-1 rounded border font-semibold"
            >
              Edit Slot
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

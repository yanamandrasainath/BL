import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, FolderKanban, Layers, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { TierBadge } from '../TierBadge';

const ADMIN_PROJECT_STATUSES = [
  'Draft',
  'Pending Approval',
  'Published',
  'Receiving Proposals',
  'In Progress',
  'Completed',
  'Rejected',
  'Cancelled'
];

export function AdminMembershipSection({ onRefreshOverview }) {
  const [data, setData] = useState({ plans: [], subscriptions: [] });
  const [editingPlan, setEditingPlan] = useState(null);
  const [cycleResult, setCycleResult] = useState(null);

  const load = async () => {
    const res = await apiFetch('/api/admin/memberships');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const savePlan = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/admin/memberships/${editingPlan.code}`, {
      method: 'PUT',
      body: JSON.stringify(editingPlan)
    });
    setEditingPlan(null);
    await load();
  };

  const runAutomation = async () => {
    const res = await apiFetch('/api/admin/run-billing-cycle', { method: 'POST', body: '{}' });
    setCycleResult(res);
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-700" />
            <span>Membership Management (4×2 Plans)</span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Configure plan prices, lead access fees, and execute automated renewal reminders & non-deactivating downgrades.
          </p>
        </div>
        <button
          type="button"
          onClick={runAutomation}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Run Billing Renewal & Downgrade Cycle</span>
        </button>
      </div>

      {cycleResult && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          <strong>Automation Completed:</strong> Reminders sent: {cycleResult.remindersSent?.length || 0} · Downgraded to Free (active): {cycleResult.downgradedAccounts?.length || 0}
        </div>
      )}

      {editingPlan && (
        <form onSubmit={savePlan} className="bg-white border border-blue-700 rounded-xl p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Edit Plan: {editingPlan.code}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" value={editingPlan.name} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} className="px-3 py-2 border rounded-md" />
            <input type="number" value={editingPlan.monthlyPriceUsd} onChange={(e) => setEditingPlan({ ...editingPlan, monthlyPriceUsd: e.target.value })} placeholder="Monthly $" className="px-3 py-2 border rounded-md" />
            <input type="number" value={editingPlan.leadUnlockFeeUsd} onChange={(e) => setEditingPlan({ ...editingPlan, leadUnlockFeeUsd: e.target.value })} placeholder="Lead $" className="px-3 py-2 border rounded-md" />
            <input type="number" value={editingPlan.minCompletedProjects} onChange={(e) => setEditingPlan({ ...editingPlan, minCompletedProjects: e.target.value })} placeholder="Min projects" className="px-3 py-2 border rounded-md" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded bg-blue-700 text-white font-semibold">Save Plan</button>
            <button type="button" onClick={() => setEditingPlan(null)} className="px-4 py-2 rounded border font-semibold">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.plans.map((p) => (
          <div key={p.code} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between text-xs">
            <div>
              <TierBadge tier={p.tier} />
              <p className="font-bold text-slate-900 mt-1.5">{p.name}</p>
              <p className="text-slate-600">${p.monthly_price_usd}/mo · Lead fee: ${p.lead_unlock_fee_usd} · Min projects: {p.min_completed_projects}</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingPlan({
                code: p.code,
                name: p.name,
                monthlyPriceUsd: p.monthly_price_usd,
                leadUnlockFeeUsd: p.lead_unlock_fee_usd,
                minCompletedProjects: p.min_completed_projects,
                directChatEnabled: p.directChatEnabled,
                active: p.active
              })}
              className="px-3 py-1.5 rounded border border-slate-300 font-semibold"
            >
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminFeaturedListingsSection() {
  const [subs, setSubs] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/memberships');
    setSubs(res.subscriptions || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleFeatured = async (s) => {
    await apiFetch(`/api/admin/experts/${s.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ homepageFeatured: !s.homepage_featured })
    });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-700" />
          <span>Featured Listings & 30-Day Showcase</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage the 30 newest members showcase and $50/mo paid homepage promotions.
        </p>
      </div>

      <div className="space-y-2.5">
        {subs.map((s) => (
          <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm">{s.name}</span>
                <TierBadge tier={s.tier} />
                {Boolean(s.homepage_featured) && (
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">Paid Featured ($50/mo)</span>
                )}
              </div>
              <p className="text-slate-500 mt-0.5">Registered: {new Date(s.registered_at).toLocaleDateString()} · Plan: {s.plan_code}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleFeatured(s)}
              className="px-3 py-1.5 rounded-md border border-slate-300 font-semibold"
            >
              {s.homepage_featured ? 'Remove Featured' : 'Activate Featured'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCategoriesSection() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ mainCategory: 'Consultants', subCategory: '', skills: '' });

  const load = async () => {
    const res = await apiFetch('/api/admin/categories');
    setItems(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const addCat = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(form) });
    setForm({ mainCategory: 'Consultants', subCategory: '', skills: '' });
    await load();
  };

  const removeCat = async (id) => {
    await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-700" />
          <span>Consultant Categories & Skills</span>
        </h2>
      </div>

      <form onSubmit={addCat} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <input type="text" value={form.mainCategory} onChange={(e) => setForm({ ...form, mainCategory: e.target.value })} placeholder="Main Category" className="px-3 py-2 border rounded-md" />
        <input type="text" required value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })} placeholder="Subcategory (e.g. Go & Rust)" className="px-3 py-2 border rounded-md" />
        <input type="text" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Skills (comma-separated)" className="px-3 py-2 border rounded-md" />
        <button type="submit" className="sm:col-span-3 w-full sm:w-auto px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">
          Add Category & Skills
        </button>
      </form>

      <div className="space-y-2.5">
        {items.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-slate-900 text-sm">{c.main_category} → {c.sub_category}</p>
              <p className="text-slate-600 mt-1">Skills: {(c.skills || []).join(', ')}</p>
            </div>
            <button type="button" onClick={() => removeCat(c.id)} className="p-1.5 rounded border border-red-200 text-red-600">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminProjectsSection({ onRefreshOverview }) {
  const [projects, setProjects] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', subCategory: 'Python', skills: 'Python, AWS', status: 'Published' });

  const load = async () => {
    const res = await apiFetch('/api/admin/projects');
    setProjects(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const createProject = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/projects', { method: 'POST', body: JSON.stringify(form) });
    setShowAdd(false);
    setForm({ title: '', description: '', subCategory: 'Python', skills: 'Python, AWS', status: 'Published' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const updateStatus = async (id, status) => {
    await apiFetch(`/api/admin/projects/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const removeProject = async (id) => {
    await apiFetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-blue-700" />
            <span>Project Management</span>
          </h2>
        </div>
        <button type="button" onClick={() => setShowAdd(!showAdd)} className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {showAdd && (
        <form onSubmit={createProject} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
          <input type="text" required placeholder="Project Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <textarea rows={2} required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
          <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">Publish Project</button>
        </form>
      )}

      <div className="space-y-3">
        {projects.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="max-w-xl">
              <p className="font-bold text-slate-900 text-sm">{p.title}</p>
              <p className="text-slate-600 mt-0.5">{p.owner_company || p.company_name} · Proposals: {p.proposalCount} · Assigned: {p.assignedCount}</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={p.status} onChange={(e) => updateStatus(p.id, e.target.value)} className="px-2.5 py-1.5 border rounded-md">
                {ADMIN_PROJECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
              <button type="button" onClick={() => removeProject(p.id)} className="p-1.5 rounded border border-red-200 text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

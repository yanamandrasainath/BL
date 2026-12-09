import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Plus, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { TierBadge } from '../TierBadge';

export function AdminUsersSection({ mode = 'all', onRefreshOverview }) {
  // mode: 'all' | 'client' | 'consultant'
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({
    role: mode === 'all' ? '' : mode,
    status: '',
    location: '',
    tier: '',
    verification: ''
  });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: 'DemoPassword123!',
    role: mode === 'consultant' ? 'consultant' : 'client',
    company: '',
    country: 'US',
    skills: 'Python, AWS'
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [activity, setActivity] = useState(null);
  const [expertEdit, setExpertEdit] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async (f = filters) => {
    const params = new URLSearchParams();
    const effectiveRole = mode === 'all' ? f.role : mode;
    if (effectiveRole) params.set('role', effectiveRole);
    if (f.status) params.set('status', f.status);
    if (f.location) params.set('location', f.location);
    if (f.tier) params.set('tier', f.tier);
    if (f.verification) params.set('verification', f.verification);
    const res = await apiFetch(`/api/admin/users?${params.toString()}`);
    setUsers(res.items || []);
  };

  useEffect(() => {
    setFilters((prev) => ({ ...prev, role: mode === 'all' ? '' : mode }));
    load({ ...filters, role: mode === 'all' ? '' : mode });
  }, [mode]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(createForm) });
    setShowCreate(false);
    setCreateForm({ name: '', email: '', password: 'DemoPassword123!', role: 'client', company: '', country: 'US', skills: 'Python, AWS' });
    setNotice('Account created and logged to audit trail.');
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const patchUser = async (id, payload, msg) => {
    await apiFetch(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setNotice(msg || 'User updated.');
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const softDeleteUser = async (id) => {
    await apiFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    setNotice('Account soft-deleted (business & financial history preserved).');
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const inspectActivity = async (u) => {
    setSelectedUser(u);
    const res = await apiFetch(`/api/admin/users/${u.id}/activity`);
    setActivity(res);
  };

  const saveExpertControl = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/admin/experts/${expertEdit.consultant_id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        completedProjects: Number(expertEdit.completed_projects),
        tier: Number(expertEdit.tier),
        verificationStatus: expertEdit.verification_status,
        verificationNotes: expertEdit.verification_notes || ''
      })
    });
    setExpertEdit(null);
    setNotice('Expert tier, project count, and verification badge updated.');
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const title = mode === 'client' ? 'Company Owners' : mode === 'consultant' ? 'Technical Experts' : 'User Management';

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Create, inspect, verify, suspend, restore, or soft-delete accounts with full audit logging.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Cancel' : 'Create Account'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          {mode === 'all' && (
            <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md">
              <option value="">All Roles</option>
              <option value="client">Company Owners</option>
              <option value="consultant">Technical Experts</option>
              <option value="admin">Admins</option>
            </select>
          )}
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Soft-Deleted</option>
          </select>
          <input type="text" placeholder="Location / Country" value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <select value={filters.tier} onChange={(e) => setFilters({ ...filters, tier: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md">
            <option value="">All Tiers</option>
            <option value="4">Tier 4 Exclusive</option>
            <option value="3">Tier 3 Premium</option>
            <option value="2">Tier 2 Verified</option>
            <option value="1">Tier 1 Standard</option>
          </select>
          <button type="button" onClick={() => load(filters)} className="px-4 py-2 rounded-md bg-slate-900 text-white font-semibold">
            Filter ({users.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <input type="text" required placeholder="Full Name" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="email" required placeholder="Email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className="px-3 py-2 border rounded-md" />
          <select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })} className="px-3 py-2 border rounded-md">
            <option value="client">Company Owner (Client)</option>
            <option value="consultant">Technical Expert</option>
            <option value="admin">Admin Staff</option>
          </select>
          <input type="text" placeholder="Company (if client)" value={createForm.company} onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="text" placeholder="Country (US, IN)" value={createForm.country} onChange={(e) => setCreateForm({ ...createForm, country: e.target.value })} className="px-3 py-2 border rounded-md" />
          <input type="text" placeholder="Skills (if expert)" value={createForm.skills} onChange={(e) => setCreateForm({ ...createForm, skills: e.target.value })} className="px-3 py-2 border rounded-md" />
          <button type="submit" className="sm:col-span-3 w-full sm:w-auto px-5 py-2 rounded-md bg-blue-700 text-white font-semibold">
            Create Account
          </button>
        </form>
      )}

      {expertEdit && (
        <form onSubmit={saveExpertControl} className="bg-white border border-blue-700 rounded-xl p-5 space-y-3 text-sm">
          <h3 className="font-bold text-slate-900">Manage Expert Tier & Verification — {expertEdit.name}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Completed Projects</label>
              <input type="number" min={0} value={expertEdit.completed_projects} onChange={(e) => setExpertEdit({ ...expertEdit, completed_projects: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Backend-Controlled Tier</label>
              <select value={expertEdit.tier} onChange={(e) => setExpertEdit({ ...expertEdit, tier: e.target.value })} className="w-full px-3 py-2 border rounded-md">
                <option value={1}>Tier 1 — Standard</option>
                <option value={2}>Tier 2 — Verified</option>
                <option value={3}>Tier 3 — Premium</option>
                <option value={4}>Tier 4 — Exclusive Partner</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Verification Decision</label>
              <select value={expertEdit.verification_status} onChange={(e) => setExpertEdit({ ...expertEdit, verification_status: e.target.value })} className="w-full px-3 py-2 border rounded-md">
                <option value="pending">Pending</option>
                <option value="submitted">Submitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">Save Expert Changes</button>
            <button type="button" onClick={() => setExpertEdit(null)} className="px-4 py-2 rounded-md border text-xs font-semibold">Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {users.map((u) => (
          <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">{u.name}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold uppercase">{u.role}</span>
                {u.tier && <TierBadge tier={u.tier} />}
                <span className={`px-2 py-0.5 rounded-full font-semibold ${u.account_status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {u.account_status}
                </span>
              </div>
              <p className="text-slate-600 mt-1">
                {u.email} · {u.company || u.location || u.country} · Joined {new Date(u.created_at).toLocaleDateString()}
                {u.consultant_id && ` · Projects: ${u.completed_projects} · Verification: ${u.verification_status}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => inspectActivity(u)} className="px-2.5 py-1 rounded border border-slate-300 font-semibold">
                Activity
              </button>
              {u.role === 'client' && !u.companyVerified && (
                <button type="button" onClick={() => patchUser(u.id, { companyVerified: true }, 'Company verified.')} className="px-2.5 py-1 rounded bg-blue-50 text-blue-800 font-semibold">
                  Verify Company
                </button>
              )}
              {u.consultant_id && (
                <button type="button" onClick={() => setExpertEdit(u)} className="px-2.5 py-1 rounded bg-teal-50 text-teal-800 font-semibold">
                  Edit Tier/Verify
                </button>
              )}
              {u.account_status === 'active' ? (
                <button type="button" onClick={() => patchUser(u.id, { accountStatus: 'suspended' }, 'Account suspended.')} className="px-2.5 py-1 rounded border border-amber-300 text-amber-800 font-semibold">
                  Suspend
                </button>
              ) : (
                <button type="button" onClick={() => patchUser(u.id, { accountStatus: 'active' }, 'Account restored.')} className="px-2.5 py-1 rounded border border-emerald-300 text-emerald-800 font-semibold">
                  Restore
                </button>
              )}
              <button type="button" onClick={() => patchUser(u.id, { resetPassword: true }, 'Password reset triggered.')} className="px-2.5 py-1 rounded border border-slate-300 font-semibold">
                Reset Access
              </button>
              {u.account_status !== 'deleted' && u.role !== 'admin' && (
                <button type="button" onClick={() => softDeleteUser(u.id)} className="p-1 rounded border border-red-200 text-red-600" title="Soft delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {selectedUser && activity && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="text-base font-bold text-slate-900">Account Activity — {selectedUser.name}</h3>
              <button type="button" onClick={() => setSelectedUser(null)}><X className="w-5 h-5" /></button>
            </div>
            <p><strong>Projects:</strong> {activity.projects.length}</p>
            <p><strong>Payments:</strong> {activity.payments.length}</p>
            <p><strong>Bookings:</strong> {activity.bookings.length}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminVerificationSection({ onRefreshOverview }) {
  const [data, setData] = useState({ experts: [], history: [] });
  const [notes, setNotes] = useState({});
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/admin/verifications');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (expert, decision) => {
    await apiFetch(`/api/admin/experts/${expert.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        verificationStatus: decision,
        verificationNotes: notes[expert.id] || ''
      })
    });
    setNotice(`${expert.name}: marked as ${decision}.`);
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-700" />
          <span>Profile Verification Workflow</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Inspect GitHub and LinkedIn proof before awarding or revoking verified status.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="space-y-3">
        {data.experts.map((ex) => (
          <div key={ex.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{ex.name}</span>
                  <TierBadge tier={ex.tier} />
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold capitalize">
                    {ex.verification_status}
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5">{ex.headline} · {ex.completed_projects} projects</p>
              </div>
              <div className="flex items-center gap-3">
                {ex.github_url ? (
                  <a href={ex.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                    GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-red-600">No GitHub</span>
                )}
                {ex.linkedin_url ? (
                  <a href={ex.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                    LinkedIn <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-red-600">No LinkedIn</span>
                )}
              </div>
            </div>

            <input
              type="text"
              placeholder="Verification review notes / resubmission request..."
              value={notes[ex.id] ?? ex.verification_notes ?? ''}
              onChange={(e) => setNotes({ ...notes, [ex.id]: e.target.value })}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
            />

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => decide(ex, 'approved')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-teal-700 text-white font-semibold">
                <UserCheck className="w-3.5 h-3.5" /> Approve
              </button>
              <button type="button" onClick={() => decide(ex, 'resubmission_requested')} className="px-3 py-1.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                Request Resubmission
              </button>
              <button type="button" onClick={() => decide(ex, 'rejected')} className="px-3 py-1.5 rounded border border-red-200 text-red-700 font-semibold">
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>

      {data.history.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Verification History</h3>
          {data.history.slice(0, 10).map((h) => (
            <p key={h.id} className="text-slate-600">
              Expert #{h.consultant_id} → <strong>{h.decision}</strong> by {h.admin_name || 'Admin'} ({new Date(h.created_at).toLocaleString()}) {h.notes ? `— ${h.notes}` : ''}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { TierBadge } from '../TierBadge';

const PROJECT_STATUSES = [
  'Draft',
  'Published',
  'Receiving proposals',
  'Consultant selected',
  'In progress',
  'Completed',
  'Cancelled'
];

const EMPTY_PROJECT_FORM = {
  title: '',
  description: '',
  subCategory: 'Python',
  skills: '',
  budgetMin: 80,
  budgetMax: 160,
  startDate: '',
  completionDate: '',
  requiredExperience: '5+ years',
  preferredLanguage: 'English',
  preferredTimezone: 'America/New_York',
  projectType: 'Hourly',
  attachmentName: '',
  attachmentUrl: '',
  status: 'Published'
};

export function MyProjectsSection({ onRefreshOverview }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT_FORM);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/client/projects');
      setProjects(res.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      if (editingId) {
        await apiFetch(`/api/client/projects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form)
        });
        setNotice('Project updated.');
      } else {
        await apiFetch('/api/client/projects', {
          method: 'POST',
          body: JSON.stringify(form)
        });
        setNotice('Project posted.');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_PROJECT_FORM);
      await loadProjects();
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setNotice(err.message || 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      description: p.description,
      subCategory: p.subCategory || 'Python',
      skills: (p.skills || []).join(', '),
      budgetMin: p.budgetMin,
      budgetMax: p.budgetMax,
      startDate: p.startDate || '',
      completionDate: p.completionDate || '',
      requiredExperience: p.requiredExperience || '',
      preferredLanguage: p.preferredLanguage || 'English',
      preferredTimezone: p.preferredTimezone || 'America/New_York',
      projectType: p.projectType || 'Hourly',
      attachmentName: p.attachmentName || '',
      attachmentUrl: p.attachmentUrl || '',
      status: p.status || 'Published'
    });
    setShowForm(true);
  };

  const handleStatusChange = async (id, status) => {
    await apiFetch(`/api/client/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    await loadProjects();
    if (onRefreshOverview) onRefreshOverview();
  };

  const handleDelete = async (id) => {
    await apiFetch(`/api/client/projects/${id}`, { method: 'DELETE' });
    await loadProjects();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Projects</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Post, edit, track status, close, or remove your technical project requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_PROJECT_FORM);
            setShowForm(!showForm);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Post a Project'}</span>
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-800">
          {notice}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            {editingId ? 'Edit Project' : 'Post New Project'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Scale E-Commerce Platform to 50,000 Concurrent Users"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Description</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Outline current architecture, bottlenecks, deliverables, and goals..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Category</label>
              <select
                value={form.subCategory}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="Python">Python & Backend</option>
                <option value="Java">Java & Distributed Systems</option>
                <option value="WordPress">WordPress & WooCommerce</option>
                <option value="JavaScript & TypeScript">JavaScript & TypeScript</option>
                <option value="Cloud & DevOps">Cloud & DevOps</option>
                <option value="AI & Data Engineering">AI & Data Engineering</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Technical Skills</label>
              <input
                type="text"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="Python, FastAPI, Redis, AWS"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Budget Min ($/hr)</label>
              <input
                type="number"
                value={form.budgetMin}
                onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Budget Max ($/hr)</label>
              <input
                type="number"
                value={form.budgetMax}
                onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Completion Date</label>
              <input
                type="date"
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Experience</label>
              <input
                type="text"
                value={form.requiredExperience}
                onChange={(e) => setForm({ ...form, requiredExperience: e.target.value })}
                placeholder="e.g. 8+ years architecture leadership"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
              <input
                type="text"
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Timezone</label>
              <input
                type="text"
                value={form.preferredTimezone}
                onChange={(e) => setForm({ ...form, preferredTimezone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Type</label>
              <select
                value={form.projectType}
                onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="Hourly">Hourly Advisory</option>
                <option value="Block of Hours">Block of Hours</option>
                <option value="Monthly Retainer">Monthly Retainer</option>
                <option value="Fixed Architecture">Fixed Architecture Audit</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Attachment / Reference Doc Name</label>
              <input
                type="text"
                value={form.attachmentName}
                onChange={(e) => setForm({ ...form, attachmentName: e.target.value })}
                placeholder="e.g. Architecture-RFP.pdf"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reference Doc URL</label>
              <input
                type="text"
                value={form.attachmentUrl}
                onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                placeholder="https://docs.example.com/spec"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Project'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          You have not posted any projects yet. Click "Post a Project" above to create one.
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                      {p.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={p.status}
                    onChange={(e) => handleStatusChange(p.id, e.target.value)}
                    className="text-xs border border-slate-300 rounded-md px-2 py-1"
                  >
                    {PROJECT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                    title="Edit project"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded border border-red-200 hover:bg-red-50 text-red-600"
                    title="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                <span>Category: <strong>{p.subCategory}</strong></span>
                <span>Type: <strong>{p.projectType}</strong></span>
                <span>Budget: <strong>${p.budgetMin}–${p.budgetMax}/hr</strong></span>
                <span>Language: <strong>{p.preferredLanguage}</strong></span>
                <span>Timezone: <strong>{p.preferredTimezone}</strong></span>
                {p.attachmentName && <span>Doc: <strong>{p.attachmentName}</strong></span>}
                <span>Proposals: <strong>{p.proposalCount}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyProposalsSection({ onRefreshOverview }) {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProposals = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/client/proposals');
      setProposals(res.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
  }, []);

  const updateProposalStatus = async (id, status) => {
    await apiFetch(`/api/client/proposals/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    await loadProposals();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">My Proposals</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Review consultant bids on your projects, compare rates & timelines, and accept, shortlist, or decline.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading proposals...
        </div>
      ) : proposals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No consultant proposals received yet. Post a project or use Get Matched to attract bids.
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((pr) => (
            <div key={pr.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-700">Project: {pr.projectTitle}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <h3 className="text-base font-bold text-slate-900">{pr.consultantName}</h3>
                    <TierBadge tier={pr.tier} />
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{pr.consultantHeadline}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 capitalize">
                  {pr.status}
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                {pr.pitch}
              </p>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                <div>Proposed Budget: <strong>${pr.proposedBudget}/hr</strong></div>
                <div>Estimated Timeline: <strong>{pr.estimatedTimeline}</strong></div>
                <div>Completed Projects: <strong>{pr.completedProjects}</strong></div>
              </div>

              {pr.relevantExperience && (
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Experience:</strong> {pr.relevantExperience}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pr.status === 'accepted'}
                  onClick={() => updateProposalStatus(pr.id, 'accepted')}
                  className="px-3.5 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Accept Proposal
                </button>
                <button
                  type="button"
                  disabled={pr.status === 'shortlisted' || pr.status === 'accepted'}
                  onClick={() => updateProposalStatus(pr.id, 'shortlisted')}
                  className="px-3.5 py-1.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold disabled:opacity-50"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  disabled={pr.status === 'rejected'}
                  onClick={() => updateProposalStatus(pr.id, 'rejected')}
                  className="px-3.5 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-semibold disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GetMatchedSection({ onRefreshOverview }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '',
    description: '',
    subCategory: 'Python',
    skills: 'Python, FastAPI, AWS',
    budgetMin: 80,
    budgetMax: 160,
    preferredTimezone: user?.timezone || 'America/New_York',
    targetDate: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          source: 'get_matched',
          title: form.title,
          description: form.description,
          subCategory: form.subCategory,
          skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
          budgetMin: Number(form.budgetMin),
          budgetMax: Number(form.budgetMax),
          preferredTimezone: form.preferredTimezone,
          targetDate: form.targetDate,
          contactName: user?.name || 'Business Owner',
          contactEmail: user?.email || '',
          companyName: user?.company || ''
        })
      });
      setResult(res);
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setError(err.message || 'Unable to submit matching request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-blue-700" />
          <span>Get Matched (Free Lead Delivery)</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Submit your requirements once and StackBridge delivers your brief directly as free leads to the top matching verified consultants.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Requirement Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Architecture Review for AI-Generated SaaS Backend"
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Project Requirements</label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Share stack, scale goals, timeline, and key problems to solve..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Category</label>
          <select
            value={form.subCategory}
            onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          >
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="WordPress">WordPress</option>
            <option value="JavaScript & TypeScript">JavaScript & TypeScript</option>
            <option value="Cloud & DevOps">Cloud & DevOps</option>
            <option value="AI & Data Engineering">AI & Data Engineering</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Required Skills</label>
          <input
            type="text"
            value={form.skills}
            onChange={(e) => setForm({ ...form, skills: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Min Budget ($/hr)</label>
          <input
            type="number"
            value={form.budgetMin}
            onChange={(e) => setForm({ ...form, budgetMin: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Max Budget ($/hr)</label>
          <input
            type="number"
            value={form.budgetMax}
            onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="sm:col-span-2 w-full sm:w-auto px-6 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold"
        >
          {submitting ? 'Matching...' : 'Submit & Get Free Matches'}
        </button>
      </form>

      {result && (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Free Lead #{result.leadId} Delivered!</span>
          </div>
          <p className="mt-1 text-xs">
            Matched & notified top consultants:{' '}
            <strong>{(result.matchedConsultants || []).map((c) => c.name).join(', ')}</strong>
          </p>
        </div>
      )}
    </div>
  );
}

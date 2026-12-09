import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Lock, Send, Unlock } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { CheckoutModal } from '../CheckoutModal';

const LEAD_STATUSES = [
  'New',
  'Purchased',
  'Contacted',
  'Interested',
  'Proposal submitted',
  'Converted',
  'Not interested',
  'Closed'
];

export function LeadMarketplaceSection({ onNavigateSection, onRefreshOverview }) {
  const [data, setData] = useState(null);
  const [detailLead, setDetailLead] = useState(null);
  const [unlockTarget, setUnlockTarget] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/expert/leads');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnlock = async (lead, paymentId = null) => {
    await apiFetch(`/api/leads/${lead.id}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ paymentId })
    });
    setNotice(`Lead "${lead.title}" unlocked! Client contact details are now visible in My Leads.`);
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const handleSave = async (lead) => {
    await apiFetch(`/api/expert/leads/${lead.id}/save`, {
      method: 'POST',
      body: JSON.stringify({ saved: true, leadStatus: 'Interested' })
    });
    setNotice(`Saved "${lead.title}" to My Leads.`);
    await load();
  };

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading Lead Marketplace...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">Lead Marketplace</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Your current tier lead fee: <strong>${data.tierLeadFeeUsd}</strong> per lead (Get Matched submissions are free). Client contact info stays masked until unlocked.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-4">
        {data.marketplace.map((lead) => (
          <div key={lead.id} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{lead.title}</h3>
                  {lead.freeForMatched ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                      Get Matched · Free Lead
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                      Lead Fee: ${lead.leadPriceUsd}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{lead.description}</p>
              </div>
              <span className="text-xs text-slate-500">
                Posted {new Date(lead.createdAt).toLocaleDateString()}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(lead.skills || []).map((sk) => (
                <span key={sk} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                  {sk}
                </span>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>Budget: <strong>${lead.budgetMin}–${lead.budgetMax}/hr</strong></div>
              <div>Category: <strong>{lead.subCategory}</strong></div>
              <div>Location: <strong>{lead.clientLocation}</strong></div>
              <div>Hours/TZ: <strong>{lead.preferredTimezone}</strong></div>
            </div>

            <div className="mt-3 text-xs text-slate-600 flex items-center gap-2">
              {lead.unlocked ? (
                <span className="text-emerald-800 font-semibold">
                  Client Contact: {lead.contactName} ({lead.contactEmail}) · {lead.companyName}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{lead.contactName} · {lead.contactEmail}</span>
                </span>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailLead(detailLead?.id === lead.id ? null : lead)}
                className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                {detailLead?.id === lead.id ? 'Hide Details' : 'View Lead Details'}
              </button>

              {!lead.unlocked && (
                <button
                  type="button"
                  onClick={() => {
                    if (lead.leadPriceUsd === 0) {
                      handleUnlock(lead, null);
                    } else {
                      setUnlockTarget(lead);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{lead.leadPriceUsd === 0 ? 'Claim Free Lead' : `Purchase Lead ($${lead.leadPriceUsd})`}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSave(lead)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{lead.saved ? 'Saved' : 'Save Lead'}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('browse_projects')}
                className="px-3 py-1.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold"
              >
                Submit Proposal
              </button>
            </div>

            {detailLead?.id === lead.id && (
              <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                <p><strong>Timeline:</strong> {lead.timeline}</p>
                <p><strong>Project Type:</strong> {lead.projectType}</p>
                <p><strong>Experience Required:</strong> {lead.requiredExperience || 'Verified technical specialist'}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <CheckoutModal
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        title={`Unlock Lead — ${unlockTarget?.title || ''}`}
        description="Reveal private client name, email, phone, and company details."
        purpose="lead_unlock"
        amountUsd={unlockTarget?.leadPriceUsd || 0}
        referenceId={String(unlockTarget?.id || '')}
        onSuccess={(payment) => handleUnlock(unlockTarget, payment.id)}
      />
    </div>
  );
}

export function MyLeadsSection() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/expert/leads');
      setLeads(res.myLeads || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateLead = async (leadId, patch) => {
    await apiFetch(`/api/expert/leads/${leadId}/manage`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">My Leads</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage purchased, saved, and Get Matched leads across your pipeline statuses and follow-up notes.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading your leads...
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No leads in your pipeline yet. Visit Lead Marketplace to purchase or save leads.
        </div>
      ) : (
        <div className="space-y-4">
          {leads.map((l) => (
            <div key={l.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{l.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {l.unlocked
                      ? `Unlocked (${l.feePaid > 0 ? `$${l.feePaid} paid` : 'Free'}) · ${l.contactName} (${l.contactEmail}) · ${l.companyName}`
                      : 'Saved / Matched (Unlock required to reveal private contact info)'}
                  </p>
                </div>

                <select
                  value={l.leadStatus}
                  onChange={(e) => updateLead(l.id, { leadStatus: e.target.value })}
                  className="text-xs font-semibold border border-slate-300 rounded-md px-2.5 py-1.5"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={notesDraft[l.id] ?? l.followUpNotes ?? ''}
                  onChange={(e) => setNotesDraft({ ...notesDraft, [l.id]: e.target.value })}
                  placeholder="Add follow-up notes..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs"
                />
                <button
                  type="button"
                  onClick={() => updateLead(l.id, { followUpNotes: notesDraft[l.id] ?? l.followUpNotes ?? '' })}
                  className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold"
                >
                  Save Note
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BrowseProjectsSection({ onRefreshOverview }) {
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({ skill: '', category: '', projectType: '', minBudget: '', maxBudget: '' });
  const [activeLead, setActiveLead] = useState(null);
  const [proposalForm, setProposalForm] = useState({ pitch: '', proposedBudget: 120, estimatedTimeline: '4 weeks' });
  const [notice, setNotice] = useState('');

  const load = async (f = filters) => {
    const params = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    const res = await apiFetch(`/api/expert/projects-board?${params.toString()}`);
    setProjects(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const submitProposal = async (e) => {
    e.preventDefault();
    await apiFetch('/api/expert/proposals', {
      method: 'POST',
      body: JSON.stringify({ leadId: activeLead.id, ...proposalForm })
    });
    setNotice(`Proposal submitted for "${activeLead.title}".`);
    setActiveLead(null);
    setProposalForm({ pitch: '', proposedBudget: 120, estimatedTimeline: '4 weeks' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Browse Projects</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Find open client project requirements and submit competitive proposals.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(filters);
          }}
          className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-sm"
        >
          <input
            type="text"
            placeholder="Skill (Python, AWS...)"
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          >
            <option value="">All Categories</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="WordPress">WordPress</option>
            <option value="JavaScript & TypeScript">JavaScript & TypeScript</option>
            <option value="Cloud & DevOps">Cloud & DevOps</option>
          </select>
          <select
            value={filters.projectType}
            onChange={(e) => setFilters({ ...filters, projectType: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          >
            <option value="">All Project Types</option>
            <option value="Hourly">Hourly</option>
            <option value="Block of Hours">Block of Hours</option>
            <option value="Monthly Retainer">Monthly Retainer</option>
            <option value="Fixed Architecture">Fixed Architecture</option>
          </select>
          <input
            type="number"
            placeholder="Min $/hr"
            value={filters.minBudget}
            onChange={(e) => setFilters({ ...filters, minBudget: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          />
          <input
            type="number"
            placeholder="Max $/hr"
            value={filters.maxBudget}
            onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs"
          >
            Filter ({projects.length})
          </button>
        </form>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {activeLead && (
        <form onSubmit={submitProposal} className="bg-white border border-teal-700 rounded-xl p-5 space-y-3 text-sm">
          <h3 className="text-base font-bold text-slate-900">
            Submit Proposal — {activeLead.title}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Proposed Rate ($/hr)</label>
              <input
                type="number"
                required
                value={proposalForm.proposedBudget}
                onChange={(e) => setProposalForm({ ...proposalForm, proposedBudget: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Completion Time</label>
              <input
                type="text"
                required
                value={proposalForm.estimatedTimeline}
                onChange={(e) => setProposalForm({ ...proposalForm, estimatedTimeline: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Proposal Pitch & Architecture Approach</label>
              <textarea
                rows={3}
                required
                value={proposalForm.pitch}
                onChange={(e) => setProposalForm({ ...proposalForm, pitch: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold">
              <Send className="w-3.5 h-3.5" />
              <span>Send Proposal</span>
            </button>
            <button type="button" onClick={() => setActiveLead(null)} className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {projects.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{p.companyName} · {p.clientLocation} · {p.projectType}</p>
                <p className="mt-2 text-sm text-slate-600">{p.description}</p>
              </div>
              <span className="text-xs font-bold text-slate-900">${p.budgetMin}–${p.budgetMax}/hr</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(p.skills || []).map((sk) => (
                <span key={sk} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">{sk}</span>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500">Status: {p.status}</span>
              {p.myProposalStatus ? (
                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-semibold capitalize">
                  Proposal: {p.myProposalStatus}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveLead(p)}
                  className="px-4 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  Submit Proposal
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExpertProposalsSection({ onRefreshOverview }) {
  const [proposals, setProposals] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const res = await apiFetch('/api/expert/proposals');
    setProposals(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveEdit = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/expert/proposals/${editing.id}`, {
      method: 'PUT',
      body: JSON.stringify(editing)
    });
    setEditing(null);
    await load();
  };

  const withdraw = async (id) => {
    await apiFetch(`/api/expert/proposals/${id}/withdraw`, { method: 'PATCH' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">My Proposals</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Track submitted proposals, client status updates, and edit or withdraw pending bids.
        </p>
      </div>

      {editing && (
        <form onSubmit={saveEdit} className="bg-white border border-teal-700 rounded-xl p-5 space-y-3 text-sm">
          <h3 className="font-bold text-slate-900">Edit Proposal — {editing.project_title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="number"
              value={editing.proposedBudget}
              onChange={(e) => setEditing({ ...editing, proposedBudget: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-md"
            />
            <input
              type="text"
              value={editing.estimatedTimeline}
              onChange={(e) => setEditing({ ...editing, estimatedTimeline: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-md"
            />
            <textarea
              rows={3}
              value={editing.pitch}
              onChange={(e) => setEditing({ ...editing, pitch: e.target.value })}
              className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold">Save</button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold">Cancel</button>
          </div>
        </form>
      )}

      {proposals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No proposals submitted yet. Browse open client projects to submit your first bid.
        </div>
      ) : (
        <div className="space-y-3">
          {proposals.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{p.project_title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {p.company_name || p.client_name} · Submitted {new Date(p.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold capitalize">
                  {p.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-700">{p.pitch}</p>
              <p className="mt-2 text-xs text-slate-600">
                Proposed: <strong>${p.proposed_budget}/hr</strong> · Timeline: <strong>{p.estimated_timeline}</strong>
              </p>

              {(p.status === 'pending' || p.status === 'viewed') && (
                <div className="mt-3 pt-3 border-t border-slate-200 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing({
                      id: p.id,
                      project_title: p.project_title,
                      pitch: p.pitch,
                      proposedBudget: p.proposed_budget,
                      estimatedTimeline: p.estimated_timeline
                    })}
                    className="px-3 py-1 rounded border border-slate-300 text-xs font-semibold"
                  >
                    Edit Proposal
                  </button>
                  <button
                    type="button"
                    onClick={() => withdraw(p.id)}
                    className="px-3 py-1 rounded border border-red-200 text-red-600 text-xs font-semibold"
                  >
                    Withdraw
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

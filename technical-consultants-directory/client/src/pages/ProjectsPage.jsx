import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Lock, Plus, ShieldAlert, Unlock } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { CheckoutModal } from '../components/CheckoutModal';
import { TierBadge } from '../components/TierBadge';

export function ProjectsPage() {
  useSeo({
    title: 'Client Project Posts & Leads',
    description:
      'Browse client technical project requirements. Contact details unlock automatically or via tier-based lead fees ($25 Free, $5 Paid, $0 Tier 4 Exclusive Partner).'
  });

  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPostForm, setShowPostForm] = useState(false);

  // Post Form
  const [form, setForm] = useState({
    title: '',
    description: '',
    subCategory: 'Python',
    skillsText: 'Python, FastAPI, PostgreSQL',
    budgetMin: 80,
    budgetMax: 150,
    preferredTimezone: 'America/New_York',
    targetDate: '',
    contactName: user?.name || '',
    contactEmail: user?.email || '',
    contactPhone: '',
    companyName: user?.company || '',
    isFeaturedPost: false
  });
  const [postError, setPostError] = useState('');
  const [postSuccess, setPostSuccess] = useState('');

  // Checkout Modal State (for lead unlock or featured project post)
  const [checkoutCfg, setCheckoutCfg] = useState(null);

  const loadLeads = () => {
    setLoading(true);
    apiFetch('/api/leads')
      .then((res) => setLeads(res.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLeads();
  }, [user?.id]);

  const handleUnlockLead = async (lead) => {
    if (!user || user.role !== 'consultant') return;
    if (lead.unlockCostUsd === 0) {
      await apiFetch(`/api/leads/${lead.id}/unlock`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      loadLeads();
      return;
    }

    setCheckoutCfg({
      title: `Unlock Client Lead #${lead.id}`,
      description: `Reveal full contact name, email, phone, and company for "${lead.title}". (Tier ${user.consultant.tier} rate: $${lead.unlockCostUsd})`,
      purpose: 'lead_unlock',
      amountUsd: lead.unlockCostUsd,
      referenceId: `lead:${lead.id}`,
      metadata: { leadId: lead.id },
      onSuccess: async (payment) => {
        await apiFetch(`/api/leads/${lead.id}/unlock`, {
          method: 'POST',
          body: JSON.stringify({ paymentId: payment.id })
        });
        loadLeads();
      }
    });
  };

  const createPost = async (paymentId = null) => {
    setPostError('');
    setPostSuccess('');
    try {
      const skills = form.skillsText.split(',').map((s) => s.trim()).filter(Boolean);
      await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          source: 'project_post',
          skills,
          paymentId
        })
      });
      setShowPostForm(false);
      setPostSuccess('Client project requirement published.');
      loadLeads();
    } catch (err) {
      setPostError(err.message);
    }
  };

  const handlePostSubmit = (e) => {
    e.preventDefault();
    if (form.isFeaturedPost) {
      setCheckoutCfg({
        title: 'Featured Client Project Post ($29)',
        description: `Pin "${form.title}" to the top of the Client Project Board.`,
        purpose: 'featured_project',
        amountUsd: 29,
        referenceId: 'new_featured_post',
        metadata: { title: form.title },
        onSuccess: async (payment) => {
          await createPost(payment.id);
        }
      });
    } else {
      createPost(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Client Projects</h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse open client projects or post your own requirement. Contact details stay private until unlocked by a consultant.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPostForm(!showPostForm)}
          className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post Client Project</span>
        </button>
      </div>

      {user?.role === 'consultant' && user.consultant && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TierBadge tier={user.consultant.tier} size="md" />
            <span className="text-sm text-slate-700">
              Your lead unlock rate:{' '}
              <strong className="text-slate-900">
                {user.consultant.leadUnlockFeeUsd === 0
                  ? '$0 (Unlimited Free Leads)'
                  : `$${user.consultant.leadUnlockFeeUsd} per standard lead`}
              </strong>
            </span>
          </div>
          <Link to="/plans" className="text-xs font-semibold text-blue-700 hover:underline">
            Compare Tier Lead Rates →
          </Link>
        </div>
      )}

      {postSuccess && (
        <div className="bg-teal-50 border border-teal-200 text-teal-900 text-sm font-medium p-3.5 rounded-md">
          {postSuccess}
        </div>
      )}

      {showPostForm && (
        <form onSubmit={handlePostSubmit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Post a Technical Project Requirement</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Audit Next.js & PostgreSQL Platform Before Launch"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Category</label>
              <select
                value={form.subCategory}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                {['Python', 'Java', 'WordPress', 'JavaScript & TypeScript', 'Cloud & DevOps', 'AI & Data Engineering'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Skills (comma-separated)</label>
              <input
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hourly Budget Range ($ USD)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={form.budgetMin}
                  onChange={(e) => setForm({ ...form, budgetMin: Number(e.target.value) })}
                  className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={form.budgetMax}
                  onChange={(e) => setForm({ ...form, budgetMax: Number(e.target.value) })}
                  className="border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Timezone</label>
              <input
                type="text"
                value={form.preferredTimezone}
                onChange={(e) => setForm({ ...form, preferredTimezone: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name (Masked until unlocked)</label>
              <input
                type="text"
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email (Masked until unlocked)</label>
              <input
                type="email"
                required
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Requirements & Architecture Context</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-3 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeaturedPost}
                  onChange={(e) => setForm({ ...form, isFeaturedPost: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Pin as Featured Project Post (+$29 via Stripe / Razorpay)</span>
              </label>
            </div>
          </div>

          {postError && <p className="text-xs text-red-700 font-semibold">{postError}</p>}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowPostForm(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              {form.isFeaturedPost ? 'Checkout ($29) & Publish' : 'Publish Project Post'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading project posts...</p>
      ) : (
        <div className="space-y-4">
          {leads.map((lead) => (
            <article key={lead.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {lead.isFeaturedPost && (
                      <span className="text-[11px] font-bold uppercase bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded">
                        Featured Post
                      </span>
                    )}
                    {lead.freeForMatched && (
                      <span className="text-[11px] font-bold uppercase bg-teal-100 text-teal-900 border border-teal-300 px-2 py-0.5 rounded">
                        {lead.source === 'ai_chatbot' ? 'AI Chatbot Matched (Free)' : 'Get Matched (Free Lead)'}
                      </span>
                    )}
                    <span className="text-xs font-semibold bg-blue-50 text-blue-800 px-2 py-0.5 rounded">
                      {lead.subCategory}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{lead.title}</h2>
                </div>
                <div className="text-right">
                  <span className="block text-base font-bold text-slate-900">
                    ${lead.budgetMin}–${lead.budgetMax}/hr
                  </span>
                  <span className="text-xs text-slate-500">Timezone: {lead.preferredTimezone}</span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{lead.description}</p>

              <div className="flex flex-wrap gap-1.5">
                {lead.skills.map((sk) => (
                  <span key={sk} className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {sk}
                  </span>
                ))}
              </div>

              {/* Contact Info Reveal / Masking */}
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {lead.unlocked ? (
                  <div className="bg-teal-50 border border-teal-200 rounded-md px-3.5 py-2 text-xs text-teal-950 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Unlock className="w-3.5 h-3.5 text-teal-700" />
                      Unlocked Contact:
                    </span>
                    <span><strong>{lead.contactName}</strong> ({lead.companyName || 'Client'})</span>
                    <span>{lead.contactEmail}</span>
                    {lead.contactPhone && <span>{lead.contactPhone}</span>}
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2 text-xs text-slate-600 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>
                      Poster contact hidden: <strong>{lead.contactName}</strong> · {lead.contactEmail}
                    </span>
                  </div>
                )}

                {!lead.unlocked && (
                  user?.role === 'consultant' ? (
                    <button
                      type="button"
                      onClick={() => handleUnlockLead(lead)}
                      className="inline-flex items-center justify-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold px-4 py-2 rounded-md shrink-0"
                    >
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>
                        {lead.unlockCostUsd === 0
                          ? 'Unlock Lead Free (Tier 4 / Matched)'
                          : `Unlock Contact Details ($${lead.unlockCostUsd})`}
                      </span>
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline shrink-0"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Sign in as Consultant to unlock</span>
                    </Link>
                  )
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {checkoutCfg && (
        <CheckoutModal
          open={Boolean(checkoutCfg)}
          onClose={() => setCheckoutCfg(null)}
          {...checkoutCfg}
        />
      )}
    </div>
  );
}

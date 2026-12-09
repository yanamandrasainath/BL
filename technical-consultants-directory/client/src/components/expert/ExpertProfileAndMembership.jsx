import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Eye,
  Github,
  Globe,
  Linkedin,
  ShieldCheck,
  X
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { TierBadge } from '../TierBadge';
import { CheckoutModal } from '../CheckoutModal';

export function ExpertProfileSection({ onRefreshOverview }) {
  const { refreshMe } = useAuth();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const load = async () => {
    const res = await apiFetch('/api/expert/profile');
    const p = res.profile;
    setForm({
      ...p,
      languagesSpoken: (p.languagesSpoken || []).join(', '),
      subCategories: (p.subCategories || []).join(', '),
      subSubCategories: (p.subSubCategories || []).join(', '),
      skills: (p.skills || []).join(', '),
      programmingLanguages: (p.programmingLanguages || []).join(', '),
      frameworksTools: (p.frameworksTools || []).join(', ')
    });
  };

  useEffect(() => {
    load();
  }, []);

  if (!form) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading professional profile...
      </div>
    );
  }

  const saveProfile = async (submitForVerification = false) => {
    setSaving(true);
    setNotice('');
    try {
      const res = await apiFetch('/api/expert/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...form, submitForVerification })
      });
      await refreshMe();
      await load();
      if (onRefreshOverview) onRefreshOverview();
      setNotice(
        submitForVerification
          ? res.profileVerified
            ? 'Profile saved and submitted for BusinessLabs verification.'
            : 'Profile saved. Add both GitHub & LinkedIn URLs to complete verification.'
          : 'Professional profile saved to database.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Professional Profile</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Complete your public consultant profile, verification links, hourly/project pricing, and visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Public Profile</span>
          </button>
          <button
            type="button"
            onClick={() => saveProfile(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Submit for Verification</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveProfile(false);
        }}
        className="space-y-6 text-sm"
      >
        {/* Personal Information */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
            Personal Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['name', 'Full Name'],
              ['profilePhoto', 'Profile Photo URL'],
              ['headline', 'Professional Headline'],
              ['contactPhone', 'Phone / Contact Details'],
              ['locationCountry', 'Country Code (e.g. US, IN, DE)'],
              ['locationState', 'State / Region'],
              ['locationCity', 'City'],
              ['languagesSpoken', 'Languages Spoken (comma-separated)']
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
                <input
                  type="text"
                  value={form[key] || ''}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                readOnly
                value={form.email || ''}
                className="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-500 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Visibility</label>
              <select
                value={form.profileVisibility || 'public'}
                onChange={(e) => setForm({ ...form, profileVisibility: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="public">Public (Visible in Directory)</option>
                <option value="private">Private (Hidden from Directory)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">About Me</label>
              <textarea
                rows={3}
                value={form.bio || ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
            Professional Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Consultant Category / Role</label>
              <select
                value={form.roleType || 'Technical Consultant'}
                onChange={(e) => setForm({ ...form, roleType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="Fractional CTO">Fractional CTO</option>
                <option value="Technical Consultant">Technical Consultant</option>
                <option value="Senior Developer & Freelancer">Senior Developer & Freelancer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Years of Experience</label>
              <input
                type="number"
                min={0}
                value={form.yearsExperience ?? 5}
                onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            {[
              ['subCategories', 'Subcategories (e.g. Python, Cloud & DevOps)'],
              ['subSubCategories', 'Specializations (e.g. FastAPI, AWS Architecture)'],
              ['skills', 'Technical Skills (comma-separated)'],
              ['programmingLanguages', 'Programming Languages'],
              ['frameworksTools', 'Frameworks & Tools'],
              ['industryExperience', 'Industry Experience (Fintech, SaaS, E-Commerce)'],
              ['previousCompanies', 'Previous Companies'],
              ['educationCertifications', 'Education & Certifications']
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
                <input
                  type="text"
                  value={form[key] || ''}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            ))}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Implementation & Handoff Documentation Standards
              </label>
              <textarea
                rows={2}
                value={form.documentationStandards || ''}
                onChange={(e) => setForm({ ...form, documentationStandards: e.target.value })}
                placeholder="e.g. RFC ADRs, OpenAPI specs, CI/CD runbooks, onboarding video walkthroughs"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Verification Links & Pricing */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
            Verification Links & Pricing
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['githubUrl', 'GitHub URL (Required for verification)'],
              ['linkedinUrl', 'LinkedIn URL (Required for verification)'],
              ['portfolioWebsite', 'Personal Portfolio Website'],
              ['otherLinks', 'Other Professional Links']
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
                <input
                  type="url"
                  value={form[key] || ''}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min Hourly Rate</label>
              <input
                type="number"
                value={form.hourlyMin ?? 80}
                onChange={(e) => setForm({ ...form, hourlyMin: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Hourly Rate</label>
              <input
                type="number"
                value={form.hourlyMax ?? 150}
                onChange={(e) => setForm({ ...form, hourlyMax: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Call Fee</label>
              <input
                type="number"
                value={form.consultationFee ?? 75}
                onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
              <select
                value={form.pricingCurrency || 'USD'}
                onChange={(e) => setForm({ ...form, pricingCurrency: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project-Based Pricing Packages</label>
              <input
                type="text"
                value={form.projectPricing || ''}
                onChange={(e) => setForm({ ...form, projectPricing: e.target.value })}
                placeholder="e.g. Architecture Audit: $2,500 fixed · Monthly Fractional CTO Retainer: $4,500/mo"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold"
          >
            {saving ? 'Saving Profile...' : 'Save Professional Profile'}
          </button>
        </div>
      </form>

      {/* Public Profile Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{form.name}</h3>
                <p className="text-sm text-slate-600">{form.headline}</p>
              </div>
              <button type="button" onClick={() => setPreviewOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700">{form.bio}</p>
            <div className="text-xs text-slate-600 space-y-1">
              <p><strong>Rate:</strong> {form.pricingCurrency} {form.hourlyMin}–{form.hourlyMax}/hr (Consult: {form.consultationFee})</p>
              <p><strong>Location:</strong> {form.locationCity}, {form.locationState} {form.locationCountry} ({form.timezone})</p>
              <p><strong>Skills:</strong> {form.skills}</p>
              <p><strong>Documentation Standards:</strong> {form.documentationStandards || '—'}</p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              {form.githubUrl && (
                <a href={form.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                  <Github className="w-4 h-4" /> GitHub
                </a>
              )}
              {form.linkedinUrl && (
                <a href={form.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                  <Linkedin className="w-4 h-4" /> LinkedIn
                </a>
              )}
              {form.portfolioWebsite && (
                <a href={form.portfolioWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                  <Globe className="w-4 h-4" /> Website
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ExpertMembershipSection({ onRefreshOverview }) {
  const [data, setData] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/expert/membership');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading membership & tier details...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-teal-700" />
              <span>Membership & Badges</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Completed projects unlock higher membership tiers, lower lead fees, and direct client messaging.
            </p>
          </div>
          <TierBadge tier={data.tierNumber} size="md" />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Completed Projects</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.completedProjects}</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Current Lead Fee</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">${data.currentTier.leadUnlockFeeUsd}</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 font-semibold">Renewal Date</p>
            <p className="text-sm font-bold text-slate-900 mt-2">
              {data.renewalDate ? new Date(data.renewalDate).toLocaleDateString() : 'Free Plan (No Expiry)'}
            </p>
          </div>
        </div>

        {data.nextTierRequirement && (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
            <strong>Next Tier:</strong> Tier {data.nextTierRequirement.tier} ({data.nextTierRequirement.name}) requires{' '}
            {data.nextTierRequirement.minCompletedProjects} completed projects ({data.nextTierRequirement.remainingProjects} remaining).
          </div>
        )}

        <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Note on BusinessLabs tier rules: standard thresholds overlap at 5 projects and leave 11–25 unallocated; confirm exact automatic upgrade thresholds with your BusinessLabs mentor before switching auto-tier rules.
          </span>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* 4x2 Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data.plans || []).map((plan) => {
          const isCurrent = plan.code === data.planCode;
          const locked = plan.tier > data.unlockedMaxTier;
          return (
            <div key={plan.code} className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${isCurrent ? 'border-teal-700 ring-1 ring-teal-700' : 'border-slate-200'}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <TierBadge tier={plan.tier} />
                  <span className="text-lg font-bold text-slate-900">
                    ${plan.monthlyPriceUsd}/mo
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-2">{plan.name}</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Lead fee: <strong>${plan.leadUnlockFeeUsd}</strong> · Direct chat:{' '}
                  <strong>{plan.directChatEnabled ? 'Enabled' : 'Disabled'}</strong> · Min projects:{' '}
                  <strong>{plan.minCompletedProjects}</strong>
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                {isCurrent ? (
                  <span className="inline-block px-3 py-1.5 rounded bg-teal-50 text-teal-800 text-xs font-semibold">
                    Current Plan
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedPlan({ ...plan, allowFastTrackPreview: locked })}
                    className="px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                  >
                    {locked ? `Upgrade (Demo Preview · Needs ${plan.minCompletedProjects} projects)` : 'Select & Upgrade'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-base font-bold text-slate-900 mb-3">Membership Payment History</h3>
        {data.paymentHistory.length === 0 ? (
          <p className="text-xs text-slate-500">No membership payments recorded yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {data.paymentHistory.map((p) => (
              <div key={p.id} className="p-3 rounded border border-slate-200 flex items-center justify-between">
                <span>{p.purpose} ({p.gateway.toUpperCase()} · {p.gateway_payment_id})</span>
                <strong>{p.currency} {p.amount}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <CheckoutModal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={`Upgrade to ${selectedPlan?.name || ''}`}
        description="Razorpay (INR) for India, Stripe (USD) outside India."
        purpose="membership_upgrade"
        amountUsd={selectedPlan?.monthlyPriceUsd || 0}
        metadata={{
          planCode: selectedPlan?.code,
          allowFastTrackPreview: selectedPlan?.allowFastTrackPreview
        }}
        onSuccess={async () => {
          setNotice(`Membership updated to ${selectedPlan?.name}. Confirmation email sent.`);
          await load();
          if (onRefreshOverview) onRefreshOverview();
        }}
      />
    </div>
  );
}

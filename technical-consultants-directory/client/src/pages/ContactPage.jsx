import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';

export function ContactPage() {
  useSeo({
    title: 'Contact Site Administrators',
    description:
      'Reach StackBridge Directory administrators for platform support, enterprise consultant matching, billing inquiries, or verification appeals.'
  });

  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    role: 'client',
    inquiryType: 'Platform Support',
    budgetRange: '$5,000 - $15,000',
    preferredTimezone: 'America/New_York',
    urgency: 'normal',
    referenceUrl: '',
    sourceChannel: 'footer_contact_page',
    message: ''
  });
  const [submittedId, setSubmittedId] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setSubmittedId(res.id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
          <Mail className="w-4 h-4" />
          <span>Administrator Contact</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Contact Us</h1>
        <p className="text-sm text-slate-600 mt-1">
          Complete the structured intake fields below or email us directly at{' '}
          <a href="mailto:support@stackbridge.io" className="font-semibold text-blue-700 hover:underline">
            support@stackbridge.io
          </a>
          .
        </p>
      </div>

      {submittedId ? (
        <div className="bg-teal-50 border border-teal-200 rounded-lg p-6 space-y-2">
          <div className="flex items-center gap-2 text-teal-900 font-bold text-base">
            <CheckCircle2 className="w-5 h-5" />
            <span>Inquiry #{submittedId} Logged for Site Administrators</span>
          </div>
          <p className="text-sm text-teal-800">
            Thank you. Administrators can inspect your ticket details (company, inquiry type, budget, timezone, and urgency) directly in the Admin Console.
          </p>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="mt-2 bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-md"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization</label>
              <input
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="client">Client / Hiring Company</option>
                <option value="consultant">Technical Consultant / Fractional CTO</option>
                <option value="partner">Sponsor / Advertising Partner</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Category</label>
              <select
                value={form.inquiryType}
                onChange={(e) => setForm({ ...form, inquiryType: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="Platform Support">Platform Support</option>
                <option value="Enterprise Matching">Enterprise Consultant Matching</option>
                <option value="Billing & Plans">Billing, Stripe / Razorpay & Membership Plans</option>
                <option value="Verification Appeal">GitHub / LinkedIn Verification Review</option>
                <option value="Banner Advertising">Banner Space & Sponsorship</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project / Engagement Budget</label>
              <select
                value={form.budgetRange}
                onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="Under $5,000">Under $5,000</option>
                <option value="$5,000 - $15,000">$5,000 – $15,000</option>
                <option value="$15,000 - $50,000">$15,000 – $50,000</option>
                <option value="$50,000+">$50,000+</option>
                <option value="N/A">Not Applicable</option>
              </select>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Urgency Level</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="low">Low — General Question</option>
                <option value="normal">Normal — Within 24 Hours</option>
                <option value="high">High — Production Blocker / Urgent Launch</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reference URL (GitHub, Profile, or Project Link)</label>
              <input
                type="url"
                value={form.referenceUrl}
                onChange={(e) => setForm({ ...form, referenceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-3 text-sm"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-700 font-semibold">{error}</p>}

          <button
            type="submit"
            className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm py-2.5 rounded-md"
          >
            Send Message to Administrators
          </button>
        </form>
      )}
    </div>
  );
}

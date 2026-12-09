import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function GetMatchedPage() {
  useSeo({
    title: 'Get Matched — Free Consultant Matching',
    description:
      'Submit your architecture goals, stack, and timeline through the Get Matched tool. Requests are delivered directly to verified consultants as free leads.'
  });

  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '',
    subCategory: 'Python',
    skillsText: 'Python, FastAPI, AWS',
    budgetMin: 90,
    budgetMax: 160,
    preferredTimezone: 'America/New_York',
    targetDate: '',
    description: '',
    contactName: user?.name || '',
    contactEmail: user?.email || '',
    companyName: user?.company || ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const skills = form.skillsText.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await apiFetch('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          source: 'get_matched',
          skills
        })
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-slate-900 text-white rounded-lg p-6 sm:p-8">
        <span className="inline-block text-xs font-semibold bg-teal-700 text-white px-2.5 py-1 rounded mb-3">
          Free Service
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold">
          Tell Us What You Need — Get Matched Free
        </h1>
        <p className="text-sm text-slate-300 mt-2 leading-relaxed">
          Share your project goals below. We will send your request directly to up to 3 matching consultants so they can respond quickly at no extra cost.
        </p>
      </div>

      {result ? (
        <div className="bg-white border border-teal-300 rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 text-teal-800 font-bold text-lg">
            <CheckCircle2 className="w-6 h-6" />
            <span>Matched Lead #{result.leadId} Delivered</span>
          </div>
          <p className="text-sm text-slate-700">
            Your project brief was delivered as a free matched lead to the following prioritized consultants (notification emails logged):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(result.matchedConsultants || []).map((mc) => (
              <Link
                key={mc.id}
                to={`/consultants/${mc.slug}`}
                className="border border-slate-200 hover:border-blue-700 rounded-md p-3.5 flex items-center justify-between"
              >
                <span className="text-sm font-bold text-slate-900">{mc.name}</span>
                <ArrowRight className="w-4 h-4 text-blue-700" />
              </Link>
            ))}
          </div>
          <div className="pt-2 flex gap-3">
            <Link to="/projects" className="bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-md">
              View on Project Board
            </Link>
            <button
              type="button"
              onClick={() => setResult(null)}
              className="border border-slate-300 text-slate-700 text-xs font-semibold px-4 py-2 rounded-md"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Goal / Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Validate SaaS Architecture & Prepare Developer Documentation"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Required Skills</label>
              <input
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hourly Budget ($ USD)</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Start Date</label>
              <input
                type="date"
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
              <input
                type="email"
                required
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project Requirements</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe current stack, AI-generated code concerns, expected concurrent traffic, or migration goals..."
                className="w-full border border-slate-300 rounded-md p-3 text-sm"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-700 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-sm py-3 rounded-md"
          >
            {submitting ? 'Matching Consultants...' : 'Submit & Get Matched Free'}
          </button>
        </form>
      )}
    </div>
  );
}

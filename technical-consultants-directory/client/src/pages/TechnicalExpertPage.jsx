import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Github,
  Lock,
  MessageSquare,
  Sparkles,
  UserPlus
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';

export function TechnicalExpertPage() {
  useSeo({
    title: 'For Technical Experts — Fractional CTO & Consultant Portal',
    description:
      'Dedicated portal for fractional CTOs, technical consultants, and senior engineers. Get 30-day homepage showcase, unlock higher tiers, set Calendly-style hours, and access client leads.'
  });

  const { user, meta } = useAuth();
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    apiFetch('/api/leads')
      .then((res) => setLeads((res.items || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  const tiers = meta?.tiers ? Object.values(meta.tiers) : [];

  return (
    <div className="space-y-12 pb-12">
      <section className="bg-slate-900 text-white border-b border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-block bg-teal-700 text-white text-xs font-semibold px-3 py-1 rounded">
              For Technical Experts · Fractional CTOs & Senior Engineers
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
              Monetize Your Architectural Expertise on Flexible Hourly Terms
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              Join verified peers advising high-growth SMBs. New members receive 30 days on the Homepage Showcase automatically, earn lower lead fees as completed projects grow, and accept paid consultation bookings directly on their schedule.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              {user?.role === 'consultant' ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-md"
                >
                  <span>Open Consultant Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/login?mode=register"
                  className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-md"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Join as Technical Expert</span>
                </Link>
              )}
              <Link
                to="/plans"
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-semibold px-5 py-2.5 rounded-md"
              >
                <Award className="w-4 h-4" />
                <span>View 4×2 Membership Plans</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 space-y-3.5">
              <h2 className="text-base font-bold text-white">Expert Benefits Included</h2>
              <ul className="space-y-2.5 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span><strong>30-Day Free Homepage Showcase</strong> on signup (add $50/mo anytime after).</span>
                </li>
                <li className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span><strong>Calendly-Style Weekly Hours</strong> & paid consultation fee setup with automatic emails.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Github className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span><strong>GitHub & LinkedIn Verification</strong> plus portfolio case studies on your profile.</span>
                </li>
                <li className="flex items-start gap-2">
                  <MessageSquare className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                  <span><strong>Direct Client Messaging</strong> unlocked on Paid Tiers 2–4 (with Stripe & Razorpay billing).</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Tier Progression Based on Completed Projects
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Complete projects on the platform to unlock higher badges and drop your lead unlock fee from $25 down to $0.
            </p>
          </div>
          <Link to="/plans" className="text-sm font-semibold text-blue-700 hover:underline">
            Compare all 4×2 plans →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tiers.map((t) => (
            <div key={t.tier} className="card-clean rounded-xl p-5 space-y-3">
              <TierBadge tier={t.tier} />
              <div className="text-2xl font-bold text-slate-900">
                ${t.monthlyPriceUsd}
                <span className="text-xs font-normal text-slate-500">/mo base</span>
              </div>
              <p className="text-xs font-semibold text-slate-800">
                Unlock at: {t.minCompletedProjects === 26 ? '> 25' : `${t.minCompletedProjects}+`} completed projects
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span>Lead fee: <strong>{t.leadUnlockFeeUsd === 0 ? '$0 Free Unlimited' : `$${t.leadUnlockFeeUsd}`}</strong></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span>Direct chat: <strong>{t.directChatEnabled ? 'Enabled' : 'Locked (Free tier)'}</strong></span>
                </li>
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Live Client Leads Waiting for Experts</h2>
            <p className="text-sm text-slate-600 mt-1">
              Get Matched & AI Chatbot leads are delivered free; standard project posts unlock by your tier rate.
            </p>
          </div>
          <Link to="/projects" className="text-sm font-semibold text-blue-700 hover:underline">
            Open Lead Board →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {leads.map((lead) => (
            <div key={lead.id} className="card-clean rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900">{lead.title}</h3>
                <span className="text-sm font-bold text-slate-900 shrink-0">
                  ${lead.budgetMin}–${lead.budgetMax}/hr
                </span>
              </div>
              <p className="text-xs text-slate-600 line-clamp-2">{lead.description}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  {lead.freeForMatched ? 'Free Matched Lead' : `Unlock from $0–$${lead.unlockCostUsd}`}
                </span>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3 py-1.5 rounded-md"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>View & Unlock</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

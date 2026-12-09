import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  MinusCircle,
  Search,
  Sparkles,
  Star
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { TierBadge } from '../components/TierBadge';

export function BusinessOwnerPage() {
  useSeo({
    title: 'For Business Owners — Hire Verified Technical Experts',
    description:
      'Dedicated workspace for business owners to compare part-time employees vs. technical experts, search by open dates, get matched free, and book consultations.'
  });

  const [experts, setExperts] = useState([]);
  const [quickDate, setQuickDate] = useState('');

  useEffect(() => {
    apiFetch('/api/consultants?sort=priority')
      .then((res) => setExperts((res.items || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-12 pb-12">
      <section className="bg-slate-900 text-white border-b border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-block bg-blue-700 text-white text-xs font-semibold px-3 py-1 rounded">
              For Business Owners & SMB Founders
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
              Launch Faster Without Full-Time CTO Overhead or AI Code Risks
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              You do not need a $250k full-time CTO or a risky guess on a part-time coder. Book a verified technical expert hourly to validate your stack, fix bottlenecks, and document everything for your team.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/get-matched"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>Get Matched Free</span>
              </Link>
              <Link
                to="/consultants"
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-semibold px-5 py-2.5 rounded-md"
              >
                <Search className="w-4 h-4" />
                <span>Search Experts</span>
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold px-5 py-2.5 rounded-md"
              >
                <Briefcase className="w-4 h-4" />
                <span>Post a Project</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-white">
                Check Expert Availability for a Date
              </h2>
              <p className="text-xs text-slate-300">
                Pick the exact day you want to speak with a Fractional CTO or senior engineer.
              </p>
              <input
                type="date"
                value={quickDate}
                onChange={(e) => setQuickDate(e.target.value)}
                className="w-full border border-slate-600 bg-slate-900 text-white rounded-md px-3 py-2 text-sm"
              />
              <Link
                to={quickDate ? `/consultants?date=${quickDate}` : '/consultants'}
                className="block text-center w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-md"
              >
                Show Available Experts →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900">
            Part-Time Employee vs. Technical Expert
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Understand the practical difference before spending your budget.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card-clean rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="inline-block text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded mb-2">
                Hiring Option A
              </span>
              <h3 className="text-lg font-bold text-slate-900">Part-Time Employee</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {[
                'Focuses on writing assigned daily tasks rather than overall system architecture.',
                'May build on top of AI-generated bugs without security or concurrency review.',
                'Often insists on frameworks they know instead of what fits your business.',
                'Requires ongoing payroll and supervision even when you only need guidance.',
                'Knowledge often walks out the door when they leave.'
              ].map((txt) => (
                <li key={txt} className="flex items-start gap-2.5">
                  <MinusCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm">{txt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border-2 border-blue-600 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="inline-block text-xs font-semibold bg-blue-600 text-white px-2.5 py-0.5 rounded mb-2">
                Hiring Option B · Recommended
              </span>
              <h3 className="text-lg font-bold text-slate-900">Technical Expert (Fractional CTO)</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {[
                'Validates your 90% AI-built product for reliability, speed, and security before launch.',
                'Selects unbiased languages, databases, and hosting aligned to your budget.',
                'Resolves high-traffic bottlenecks and safely guides legacy migrations.',
                'Hourly or single-session pricing—book open slots directly on their calendar.',
                'Delivers structured handoff documentation so future developers onboard cleanly.'
              ].map((txt) => (
                <li key={txt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm">{txt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Ready-to-Book Technical Experts</h2>
            <p className="text-sm text-slate-600 mt-1">
              Click any expert to inspect their GitHub/LinkedIn, portfolio, and open calendar times.
            </p>
          </div>
          <Link to="/consultants" className="text-sm font-semibold text-blue-700 hover:underline">
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {experts.map((c) => (
            <div key={c.id} className="card-clean rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <Link to={`/consultants/${c.slug}`} className="text-base font-bold text-slate-900 hover:text-blue-700">
                      {c.name}
                    </Link>
                    <p className="text-xs text-slate-500">{c.roleType}</p>
                  </div>
                  <span className="text-sm font-bold text-slate-900">${c.hourlyMin}–${c.hourlyMax}/hr</span>
                </div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  <TierBadge tier={c.tier} />
                  <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {c.avgRating > 0 ? c.avgRating.toFixed(1) : 'New'}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mb-4 line-clamp-2">{c.headline}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin className="w-3.5 h-3.5" />
                  {c.locationCity || c.locationCountry}
                </span>
                <Link
                  to={`/consultants/${c.slug}`}
                  className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3.5 py-1.5 rounded-md"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Call</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

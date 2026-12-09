import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ExternalLink, MapPin, Star } from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import { BannerSlot } from '../components/BannerSlot';

const FOUNDER_STEPS = [
  {
    num: '1',
    title: 'Post a need or browse the directory',
    desc: 'Describe the problem and your budget, or filter CTOs by specialty, industry, rate and availability.'
  },
  {
    num: '2',
    title: 'Compare bids or book directly',
    desc: 'Experts bid with a pitch, a rate and the hours they can give. Shortlist, decline, or accept one — or skip bidding and book someone straight from their profile.'
  },
  {
    num: '3',
    title: 'Pay through Stripe (opening soon)',
    desc: 'Checkout is not switched on yet, so nothing is charged today. Agree the work with your expert in chat, and you will be able to pay for it here as soon as it opens.'
  }
];

const EXPERT_STEPS = [
  {
    num: '1',
    title: 'Build your profile',
    desc: 'Headline, summary, specialties, industries, rate and availability — plus a resume and portfolio files reviewers can open.'
  },
  {
    num: '2',
    title: 'Get approved',
    desc: 'A person reads every profile before it goes live. You are told what is missing if it is sent back.'
  },
  {
    num: '3',
    title: 'Bid and get booked',
    desc: 'Bid on needs in your function or take direct bookings. Payouts through your own Stripe account open shortly; you keep 100% of your rate.'
  }
];

export function HomePage() {
  useSeo({
    title: 'StackBridge — CXO Marketplace',
    description:
      'An hour of senior judgment, a block of hours to get something shipped, or a monthly retainer — from independent fractional CTOs who set their own rates.'
  });

  const { user } = useAuth();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [exclusiveExperts, setExclusiveExperts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/home/overview')
      .then((res) => {
        setProjects(res.onBoardedProjects || []);
        setExclusiveExperts(res.exclusiveExperts || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }, [location.hash, loading]);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 py-12 sm:py-16">
      <div className="max-w-4xl text-left">
        <p className="inline-block whitespace-nowrap text-sm sm:text-base font-semibold tracking-wide text-blue-700 bg-blue-50 border border-blue-200 px-3.5 py-1 rounded-full">
          CXO Marketplace
        </p>

        <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-slate-900">
          <span className="block">FRACTIONAL EXECUTIVES,</span>
          <span className="block text-blue-700 mt-1">ON YOUR TERMS</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
          An hour of senior judgment, a block of hours to get something shipped, or a monthly retainer — from independent fractional CTOs who set their own rates.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Left Box: Hire an Executive */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-xs">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              I need help
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              HIRE AN EXECUTIVE
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Post what you need or browse vetted fractional CTOs. Book by the hour, a block of hours, or a monthly retainer.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#technical-expertise"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-md text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors"
            >
              Browse experts
            </a>
            <Link
              to="/marketplace/needs/new"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-md text-sm font-semibold bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-900 transition-colors"
            >
              Post a need
            </Link>
          </div>
        </div>

        {/* Right Box: List Your Practice */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-xs">
          <div>
            <p className="text-sm font-semibold text-teal-700">
              I provide expertise
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              LIST YOUR PRACTICE
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              List your practice, set your rate and bid on founder needs. You keep 100% of your rate.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/marketplace/expert"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-md text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors"
            >
              Create your expert profile
            </Link>
          </div>
        </div>
      </div>

      {/* Section 1: On Boarded Projects (Synced with Dashboards) */}
      <div
        id="on-boarded-projects"
        className="mt-14 pt-12 border-t border-slate-200 scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl text-left">
            <p className="text-sm font-semibold text-blue-700">
              On Boarded Projects
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              ACTIVE CLIENT PROJECTS
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Verified technical project needs posted by companies and synced directly with the Company Owner and Technical Expert dashboards.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/sign-in?role=consultant'}
            className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap"
          >
            {user ? 'Manage in Dashboard' : 'Bid as Technical Expert'}
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading onboarded projects...</p>
        ) : projects.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No active projects posted yet.</p>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                      {proj.subCategory}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
                      {proj.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {proj.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {proj.companyName} · {proj.projectType}
                  </p>
                  <p className="mt-2.5 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {proj.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(proj.skills || []).slice(0, 5).map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    ${proj.budgetMin}–${proj.budgetMax}/hr
                  </span>
                  <Link
                    to={user ? '/dashboard' : '/sign-in?role=consultant'}
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    Open in Dashboard →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Technical Expertise (Strictly Tier 4 Exclusive Members Only) */}
      <div
        id="technical-expertise"
        className="mt-14 pt-12 border-t border-slate-200 scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl text-left">
            <p className="text-sm font-semibold text-amber-700">
              Technical Expertise · Tier 4 Exclusive Members
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              EXCLUSIVE PARTNER CTOs
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Only Tier 4 Exclusive Partner members (26+ completed projects) are showcased on the home page. Browse all tiers inside the Company Owner Dashboard.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/sign-in?role=client'}
            className="px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold whitespace-nowrap"
          >
            {user ? 'View Directory in Dashboard' : 'Hire Fractional CTO'}
          </Link>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading Tier 4 Exclusive experts...</p>
        ) : exclusiveExperts.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No Tier 4 Exclusive members available right now.</p>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {exclusiveExperts.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {c.avatarInitials}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{c.name}</h3>
                        <p className="text-xs text-slate-600">{c.headline}</p>
                      </div>
                    </div>
                    <TierBadge tier={c.tier} />
                  </div>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {c.experience || c.bio}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(c.skills || []).slice(0, 6).map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200/70">
                    <div>
                      Rate: <strong className="text-slate-900">${c.hourlyMin}–${c.hourlyMax}/hr</strong>
                    </div>
                    <div>
                      Completed Projects: <strong className="text-slate-900">{c.completedProjects}</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{c.locationCity}, {c.locationCountry} ({c.timezone})</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                      <span>{c.avgRating || '5.0'} ({c.reviewCount} reviews)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    {c.githubUrl && (
                      <a
                        href={c.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {c.linkedinUrl && (
                      <a
                        href={c.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium"
                      >
                        <span>LinkedIn</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <Link
                    to={user ? '/dashboard' : '/sign-in?role=client'}
                    className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    Connect / Book in Dashboard
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* How It Works */}
      <div className="mt-14 pt-12 border-t border-slate-200">
        <div className="max-w-4xl text-left">
          <p className="text-sm font-semibold text-slate-600">
            How it works
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-blue-700">
            TWO SIDES, ONE PROCESS
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
            Founders and executives meet on the same rails: a clear scope, a stated rate — you agree the scope in chat, then book it.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Left Box: For founders */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
            <h3 className="text-lg font-bold text-blue-700 pb-4 border-b border-slate-100">
              For founders
            </h3>
            <ol className="mt-5 space-y-5">
              {FOUNDER_STEPS.map((step) => (
                <li key={step.num} className="flex items-start gap-3.5">
                  <span className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h4 className="text-base font-semibold text-slate-900">
                      {step.num}. {step.title}
                    </h4>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Right Box: For experts */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
            <h3 className="text-lg font-bold text-teal-700 pb-4 border-b border-slate-100">
              For experts
            </h3>
            <ol className="mt-5 space-y-5">
              {EXPERT_STEPS.map((step) => (
                <li key={step.num} className="flex items-start gap-3.5">
                  <span className="w-7 h-7 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h4 className="text-base font-semibold text-slate-900">
                      {step.num}. {step.title}
                    </h4>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Advertisement Spaces (3 Banners) */}
      <div className="mt-14 pt-12 border-t border-slate-200">
        <div className="max-w-3xl text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Featured Announcements & Partner Spaces
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            SPONSORED PLATFORM SPOTLIGHTS
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <BannerSlot slotKey="home_mid_banner" compact />
          <BannerSlot slotKey="directory_top_banner" compact />
          <BannerSlot slotKey="detail_sidebar_banner" compact />
        </div>
      </div>
    </section>
  );
}

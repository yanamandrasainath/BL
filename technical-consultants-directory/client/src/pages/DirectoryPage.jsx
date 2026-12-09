import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Filter,
  Globe,
  MapPin,
  MessageSquare,
  Search,
  SlidersHorizontal,
  Star
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import { BannerSlot } from '../components/BannerSlot';

export function DirectoryPage() {
  useSeo({
    title: 'Search Technical Consultants',
    description:
      'Filter verified technical consultants and fractional CTOs by programming skills, spoken languages, budget, location, membership tier, and open calendar dates.',
    keywords: 'search technical consultants, date availability filter, fractional CTO directory'
  });

  const { meta } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    roleType: searchParams.get('roleType') || '',
    subCategory: searchParams.get('subCategory') || '',
    subSubCategory: searchParams.get('subSubCategory') || '',
    skill: searchParams.get('skill') || '',
    language: searchParams.get('language') || '',
    location: searchParams.get('location') || '',
    tier: searchParams.get('tier') || '',
    premiumOnly: searchParams.get('premiumOnly') === 'true',
    minBudget: searchParams.get('minBudget') || '',
    maxBudget: searchParams.get('maxBudget') || '',
    date: searchParams.get('date') || '',
    sort: searchParams.get('sort') || 'priority'
  });

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== false) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params, { replace: true });

    setLoading(true);
    apiFetch(`/api/consultants?${params.toString()}`)
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [filters]);

  const categoryTree = meta?.categoryTree?.[0]?.subCategories || [];
  const selectedSubObj = categoryTree.find((c) => c.name === filters.subCategory);
  const subSubOptions = selectedSubObj ? selectedSubObj.subSubCategories : [];
  const roleTypes = meta?.categoryTree?.[0]?.roleTypes || [
    'Fractional CTO',
    'Technical Consultant',
    'Senior Developer & Freelancer'
  ];

  const updateFilter = (key, val) => {
    setFilters((prev) => ({
      ...prev,
      [key]: val,
      ...(key === 'subCategory' ? { subSubCategory: '' } : {})
    }));
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      roleType: '',
      subCategory: '',
      subSubCategory: '',
      skill: '',
      language: '',
      location: '',
      tier: '',
      premiumOnly: false,
      minBudget: '',
      maxBudget: '',
      date: '',
      sort: 'priority'
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Banner Space #2 */}
      <BannerSlot slotKey="directory_top_banner" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Technical Consultants Directory</h1>
          <p className="text-sm text-slate-600">
            {loading
              ? 'Loading matching consultants...'
              : `${items.length} verified consultant${items.length === 1 ? '' : 's'} matched${
                  filters.date ? ` with open slots on ${filters.date}` : ''
                }`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilters(!mobileFilters)}
            className="lg:hidden inline-flex items-center gap-1.5 bg-white border border-slate-300 px-3 py-2 rounded-md text-sm font-semibold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="bg-white border border-slate-300 rounded-md px-3 py-2 text-sm font-medium text-slate-800"
          >
            <option value="priority">Sort: Priority & Tier Plan</option>
            <option value="rating">Sort: Highest Client Rating</option>
            <option value="projects">Sort: Completed Projects</option>
            <option value="rate_asc">Sort: Hourly Rate (Low to High)</option>
            <option value="rate_desc">Sort: Hourly Rate (High to Low)</option>
            <option value="newest">Sort: Newest Registered</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Customized Filter Sidebar */}
        <aside
          className={`lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg p-5 space-y-4 ${
            mobileFilters ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Filter className="w-4 h-4 text-blue-700" />
              <span>Filter Consultants</span>
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Reset all
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Keyword</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="Stack, name, bio..."
                className="w-full border border-slate-300 rounded-md pl-8 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Automatic Schedule Matching — Date Availability Filter */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <label className="flex items-center gap-1.5 text-xs font-bold text-blue-900 mb-1">
              <CalendarCheck className="w-3.5 h-3.5 text-blue-700" />
              <span>Date Available</span>
            </label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => updateFilter('date', e.target.value)}
              className="w-full border border-blue-300 bg-white rounded-md px-2.5 py-1.5 text-sm"
            />
            <p className="text-[11px] text-blue-800 mt-1">
              Shows experts with open calendar slots on this date.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Technology
            </label>
            <select
              value={filters.subCategory}
              onChange={(e) => updateFilter('subCategory', e.target.value)}
              className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm bg-white"
            >
              <option value="">All Technologies</option>
              {categoryTree.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {subSubOptions.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Specialty
              </label>
              <select
                value={filters.subSubCategory}
                onChange={(e) => updateFilter('subSubCategory', e.target.value)}
                className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm bg-white"
              >
                <option value="">All {filters.subCategory} Topics</option>
                {subSubOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Max Hourly Budget ($ USD)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min $"
                value={filters.minBudget}
                onChange={(e) => updateFilter('minBudget', e.target.value)}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                placeholder="Max $"
                value={filters.maxBudget}
                onChange={(e) => updateFilter('maxBudget', e.target.value)}
                className="border border-slate-300 rounded-md px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMoreFiltersOpen(!moreFiltersOpen)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 hover:bg-slate-100"
          >
            <span>More Filters (Language, Location, Tier)</span>
            {moreFiltersOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {moreFiltersOpen && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={filters.roleType}
                  onChange={(e) => updateFilter('roleType', e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm bg-white"
                >
                  <option value="">All Roles</option>
                  {roleTypes.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Specific Skill
                </label>
                <input
                  type="text"
                  value={filters.skill}
                  onChange={(e) => updateFilter('skill', e.target.value)}
                  placeholder="e.g. FastAPI, Kafka, Redis"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Language Spoken
                </label>
                <select
                  value={filters.language}
                  onChange={(e) => updateFilter('language', e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm bg-white"
                >
                  <option value="">Any Language</option>
                  {['English', 'Hindi', 'German', 'Spanish', 'French', 'Japanese'].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location / Timezone
                </label>
                <input
                  type="text"
                  value={filters.location}
                  onChange={(e) => updateFilter('location', e.target.value)}
                  placeholder="e.g. IN, US, Berlin, Kolkata"
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Membership Tier
                </label>
                <select
                  value={filters.tier}
                  onChange={(e) => updateFilter('tier', e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-2.5 py-2 text-sm bg-white"
                >
                  <option value="">All Tiers</option>
                  <option value="4">Tier 4: Exclusive Partner</option>
                  <option value="3">Tier 3: Premium Consultant</option>
                  <option value="2">Tier 2: Verified Consultant</option>
                  <option value="1">Tier 1: Standard Member (Free)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.premiumOnly}
                  onChange={(e) => updateFilter('premiumOnly', e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                <span>Direct-Chat Enabled Only (Tier 2+)</span>
              </label>
            </div>
          )}
        </aside>

        {/* Results Column */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {!loading && items.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
              <p className="text-base font-bold text-slate-900">
                No consultants matched your current filter combination.
              </p>
              <p className="text-sm text-slate-600">
                Try clearing the date filter or expanding your hourly budget range, or submit a Get Matched request for free matching.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="bg-slate-900 text-white text-sm font-semibold px-4 py-2 rounded-md"
                >
                  Clear Filters
                </button>
                <Link
                  to="/get-matched"
                  className="bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-md"
                >
                  Use Get Matched
                </Link>
              </div>
            </div>
          )}

          {items.map((c) => (
            <article
              key={c.id}
              className="card-clean rounded-xl p-5 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-md bg-slate-900 text-white font-bold text-base flex items-center justify-center shrink-0">
                    {c.avatarInitials}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/consultants/${c.slug}`}
                        className="text-lg font-bold text-slate-900 hover:text-blue-700"
                      >
                        {c.name}
                      </Link>
                      <TierBadge tier={c.tier} />
                      {c.profileVerified && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3" />
                          GitHub & LinkedIn Verified
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-slate-800">{c.headline}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{c.roleType}</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {c.locationCity ? `${c.locationCity}, ` : ''}{c.locationCountry} ({c.timezone})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5" />
                        {c.languagesSpoken.join(', ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0 flex sm:flex-col justify-between items-end gap-1 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                  <div>
                    <span className="block text-lg font-bold text-slate-900">
                      ${c.hourlyMin}–${c.hourlyMax}/hr
                    </span>
                    <span className="block text-xs text-slate-500">
                      1:1 Consultation: ${c.consultationFee}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {c.avgRating > 0 ? c.avgRating.toFixed(1) : 'New'} ({c.reviewCount})
                    </span>
                    <span>·</span>
                    <span>{c.completedProjects} completed</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 mt-3 leading-relaxed">{c.bio}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {c.subCategories.map((sc) => (
                    <span
                      key={sc}
                      className="text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded"
                    >
                      {sc}
                    </span>
                  ))}
                  {c.skills.slice(0, 5).map((sk) => (
                    <span
                      key={sk}
                      className="text-xs font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {c.openSlotsCountOnDate !== null && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1.5 rounded-md">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      {c.openSlotsCountOnDate} slots open on {filters.date}
                    </span>
                  )}

                  {c.directChatEnabled ? (
                    <Link
                      to={`/consultants/${c.slug}?tab=message`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3 py-2 rounded-md"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                      <span>Direct Message</span>
                    </Link>
                  ) : (
                    <span
                      className="text-[11px] text-slate-400 px-2"
                      title="Free Tier 1 members cannot use direct messaging"
                    >
                      Direct Chat Locked (Free Tier)
                    </span>
                  )}

                  <Link
                    to={`/consultants/${c.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-md"
                  >
                    <span>View Profile & Book</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

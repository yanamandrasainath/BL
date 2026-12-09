import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Filter,
  Lock,
  MapPin,
  MessageSquare,
  Search,
  Star,
  X
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { TierBadge } from '../TierBadge';
import { CheckoutModal } from '../CheckoutModal';
import { useAuth } from '../../context/AuthContext';

export function FindConsultantsSection({ onNavigateSection, onRefreshOverview }) {
  const { user } = useAuth();
  const [filters, setFilters] = useState({
    q: '',
    skill: '',
    minExperience: '',
    location: '',
    language: '',
    maxBudget: '',
    date: '',
    timezone: '',
    tier: '',
    verifiedOnly: false
  });
  const [consultants, setConsultants] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlug, setSelectedSlug] = useState(null);
  const [profileDetail, setProfileDetail] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [bookingConsultant, setBookingConsultant] = useState(null);
  const [bookingDate, setBookingDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingTopic, setBookingTopic] = useState('Technical Architecture & Stack Review');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadConsultants = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== false) params.set(k, String(v));
      });
      const res = await apiFetch(`/api/consultants?${params.toString()}`);
      setConsultants(res.items || []);
    } catch {
      setConsultants([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsultants();
  }, []);

  const openProfile = async (slug) => {
    setSelectedSlug(slug);
    setLoadingProfile(true);
    try {
      const res = await apiFetch(`/api/consultants/${slug}`);
      setProfileDetail(res);
    } catch {
      setProfileDetail(null);
    } finally {
      setLoadingProfile(false);
    }
  };

  const openBooking = async (consultant) => {
    setBookingConsultant(consultant);
    setFeedbackMsg('');
    const d = bookingDate;
    try {
      const res = await apiFetch(`/api/consultants/${consultant.id}/slots?date=${d}`);
      setSlots(res.slots || []);
      setSelectedSlot(res.slots?.[0]?.startTime || '');
    } catch {
      setSlots([]);
    }
  };

  const handleBookingDateChange = async (nextDate) => {
    setBookingDate(nextDate);
    if (!bookingConsultant) return;
    const res = await apiFetch(`/api/consultants/${bookingConsultant.id}/slots?date=${nextDate}`);
    setSlots(res.slots || []);
    setSelectedSlot(res.slots?.[0]?.startTime || '');
  };

  const finalizeBooking = async (paymentId = null) => {
    if (!bookingConsultant || !selectedSlot) return;
    await apiFetch('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        consultantId: bookingConsultant.id,
        bookingDate,
        startTime: selectedSlot,
        clientName: user?.name || 'Business Owner',
        clientEmail: user?.email || '',
        topic: bookingTopic,
        paymentId
      })
    });
    setFeedbackMsg(`Consultation confirmed with ${bookingConsultant.name} on ${bookingDate} at ${selectedSlot}.`);
    setBookingConsultant(null);
    if (onRefreshOverview) onRefreshOverview();
  };

  const handleConfirmBookingClick = async () => {
    if (!bookingConsultant || !selectedSlot) return;
    if (bookingConsultant.consultationFee > 0) {
      setCheckoutOpen(true);
    } else {
      await finalizeBooking(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Find Consultants</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Search verified Fractional CTOs and technical experts by stack, experience, budget, timezone, and open schedule dates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const reset = {
                q: '',
                skill: '',
                minExperience: '',
                location: '',
                language: '',
                maxBudget: '',
                date: '',
                timezone: '',
                tier: '',
                verifiedOnly: false
              };
              setFilters(reset);
              loadConsultants(reset);
            }}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Reset all filters
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadConsultants(filters);
          }}
          className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search name, role, bio..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <select
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          >
            <option value="">All Skills</option>
            <option value="Python">Python</option>
            <option value="Java">Java</option>
            <option value="PHP">PHP</option>
            <option value="React">React</option>
            <option value="WordPress">WordPress</option>
            <option value="AI">AI / ML</option>
            <option value="AWS">AWS & Cloud</option>
          </select>

          <select
            value={filters.minExperience}
            onChange={(e) => setFilters({ ...filters, minExperience: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          >
            <option value="">Any Experience</option>
            <option value="3">3+ Years</option>
            <option value="5">5+ Years</option>
            <option value="10">10+ Years</option>
          </select>

          <input
            type="text"
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            placeholder="Location (US, IN, Berlin...)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          />

          <select
            value={filters.language}
            onChange={(e) => setFilters({ ...filters, language: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Telugu">Telugu</option>
            <option value="German">German</option>
            <option value="Spanish">Spanish</option>
          </select>

          <input
            type="number"
            min={0}
            value={filters.maxBudget}
            onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
            placeholder="Max hourly budget ($)"
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          />

          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            title="Available on date"
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          />

          <select
            value={filters.timezone}
            onChange={(e) => setFilters({ ...filters, timezone: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          >
            <option value="">Any Timezone</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Asia/Kolkata">Asia/Kolkata</option>
            <option value="Europe/Berlin">Europe/Berlin</option>
            <option value="Europe/London">Europe/London</option>
          </select>

          <select
            value={filters.tier}
            onChange={(e) => setFilters({ ...filters, tier: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-md"
          >
            <option value="">All Membership Tiers</option>
            <option value="4">Tier 4: Exclusive Partner</option>
            <option value="3">Tier 3: Premium Consultant</option>
            <option value="2">Tier 2: Verified Consultant</option>
            <option value="1">Tier 1: Standard Member</option>
          </select>

          <label className="flex items-center gap-2 text-sm text-slate-700 px-3 py-2 border border-slate-200 rounded-md bg-slate-50">
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => setFilters({ ...filters, verifiedOnly: e.target.checked })}
            />
            <span>Verified GitHub & LinkedIn</span>
          </label>

          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            <Filter className="w-4 h-4" />
            <span>Apply Filters ({consultants.length})</span>
          </button>
        </form>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Searching technical experts...
        </div>
      ) : consultants.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No consultants matched your selected filters. Try widening budget or clearing date filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {consultants.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {c.avatarInitials}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                      <p className="text-xs text-slate-600">{c.headline}</p>
                    </div>
                  </div>
                  <TierBadge tier={c.tier} />
                </div>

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

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg p-3">
                  <div>
                    <span className="font-semibold text-slate-900">
                      ${c.hourlyMin}–${c.hourlyMax}/hr
                    </span>{' '}
                    (Consult ${c.consultationFee})
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">{c.completedProjects}</span>{' '}
                    completed projects
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {c.locationCity || c.locationCountry} ({c.timezone})
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {c.avgRating || '5.0'} ({c.reviewCount} reviews)
                    </span>
                  </div>
                </div>

                {c.experience && (
                  <p className="mt-2.5 text-xs text-slate-600 line-clamp-2">{c.experience}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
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
                  {c.openSlotsCountOnDate && (
                    <span className="text-emerald-700 font-semibold">
                      {c.openSlotsCountOnDate} open slots on {filters.date}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openProfile(c.slug)}
                  className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
                >
                  View Profile
                </button>
                <button
                  type="button"
                  onClick={() => openBooking(c)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Book Consultation</span>
                </button>
                {c.directChatEnabled ? (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('messages', { consultantId: c.id })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>
                ) : (
                  <span
                    title="Free Tier 1 members cannot receive direct messages"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-100 text-slate-500 text-xs font-medium"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Chat Locked (Tier 1 Free)</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Profile Drawer / Modal */}
      {selectedSlug && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {profileDetail?.consultant?.name || 'Consultant Profile'}
                </h3>
                <p className="text-sm text-slate-600">
                  {profileDetail?.consultant?.headline}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug(null);
                  setProfileDetail(null);
                }}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingProfile || !profileDetail ? (
              <p className="py-8 text-sm text-slate-500">Loading profile details...</p>
            ) : (
              <div className="mt-4 space-y-5 text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <TierBadge tier={profileDetail.consultant.tier} size="md" />
                  <span className="text-xs font-semibold text-slate-700">
                    ${profileDetail.consultant.hourlyMin}–${profileDetail.consultant.hourlyMax}/hr
                  </span>
                  <span className="text-xs text-slate-600">
                    {profileDetail.consultant.completedProjects} completed projects
                  </span>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-900">Summary & Documentation Standards</h4>
                  <p className="mt-1 text-slate-600">{profileDetail.consultant.bio}</p>
                  {profileDetail.consultant.documentationStandards && (
                    <p className="mt-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
                      <strong>Handoff Docs:</strong> {profileDetail.consultant.documentationStandards}
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="font-semibold text-slate-900">Work Portfolios ({profileDetail.portfolios.length})</h4>
                  <div className="mt-2 space-y-2">
                    {profileDetail.portfolios.length === 0 ? (
                      <p className="text-xs text-slate-500">No portfolio entries added yet.</p>
                    ) : (
                      profileDetail.portfolios.map((p) => (
                        <div key={p.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                          <p className="font-semibold text-slate-900">{p.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{p.summary}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-900">Verified Client Reviews ({profileDetail.reviews.length})</h4>
                  <div className="mt-2 space-y-2">
                    {profileDetail.reviews.map((r) => (
                      <div key={r.id} className="p-3 rounded-lg border border-slate-200">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            {r.client_name} ({r.company_name})
                          </span>
                          <span className="font-bold text-amber-600">{r.rating}/5 ★</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Book Consultation Modal */}
      {bookingConsultant && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                Book Consultation — {bookingConsultant.name}
              </h3>
              <button
                type="button"
                onClick={() => setBookingConsultant(null)}
                className="p-1 rounded hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Consultation Date
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => handleBookingDateChange(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Time Slots ({bookingConsultant.timezone})
                </label>
                {slots.length === 0 ? (
                  <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                    No open slots on this date. Pick another weekday.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.startTime}
                        type="button"
                        onClick={() => setSelectedSlot(s.startTime)}
                        className={`px-2 py-1.5 rounded text-xs font-semibold border ${
                          selectedSlot === s.startTime
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {s.startTime}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discussion Topic
                </label>
                <input
                  type="text"
                  value={bookingTopic}
                  onChange={(e) => setBookingTopic(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                <span>Consultation Fee</span>
                <span className="font-bold text-slate-900">
                  ${bookingConsultant.consultationFee} USD
                </span>
              </div>

              <button
                type="button"
                disabled={!selectedSlot}
                onClick={handleConfirmBookingClick}
                className="w-full py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm disabled:opacity-50"
              >
                {bookingConsultant.consultationFee > 0
                  ? 'Proceed to Secure Checkout'
                  : 'Confirm Free Consultation'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Consultation with ${bookingConsultant?.name || ''}`}
        description={`Confirm ${bookingDate} at ${selectedSlot} (${bookingConsultant?.timezone || ''}).`}
        purpose="consultation_booking"
        amountUsd={bookingConsultant?.consultationFee || 0}
        referenceId={String(bookingConsultant?.id || '')}
        metadata={{ bookingDate, startTime: selectedSlot }}
        onSuccess={(payment) => finalizeBooking(payment.id)}
      />
    </div>
  );
}

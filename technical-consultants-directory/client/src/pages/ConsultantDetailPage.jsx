import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Github,
  Globe,
  Linkedin,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  Star,
  Video
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import { BannerSlot } from '../components/BannerSlot';
import { CheckoutModal } from '../components/CheckoutModal';

export function ConsultantDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookingTopic, setBookingTopic] = useState('Architecture & Stack Review');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [bookingError, setBookingError] = useState('');

  // Direct Messaging
  const [chatMessages, setChatMessages] = useState([]);
  const [chatBody, setChatBody] = useState('');
  const [chatNotice, setChatNotice] = useState('');

  // Reviews
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');

  const c = data?.consultant;

  useSeo({
    title: c ? `${c.name} — ${c.roleType}` : 'Consultant Profile',
    description: c ? c.headline : 'Technical consultant profile, portfolio, and live booking calendar.',
    keywords: c ? c.skills.join(', ') : ''
  });

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/consultants/${slug}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [slug]);

  useEffect(() => {
    if (user) {
      setClientName((n) => n || user.name);
      setClientEmail((e) => e || user.email);
    }
  }, [user]);

  useEffect(() => {
    if (!c?.id || !selectedDate) return;
    apiFetch(`/api/consultants/${c.id}/slots?date=${selectedDate}`)
      .then((res) => {
        setSlots(res.slots || []);
        setSelectedSlot('');
      })
      .catch(() => setSlots([]));
  }, [c?.id, selectedDate]);

  useEffect(() => {
    if (user && c?.id && c.directChatEnabled) {
      apiFetch(`/api/messages?consultantId=${c.id}`)
        .then((res) => setChatMessages(res.items || []))
        .catch(() => {});
    }
  }, [user, c?.id, c?.directChatEnabled]);

  const executeBooking = async (paymentId = null) => {
    setBookingError('');
    try {
      const res = await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          consultantId: c.id,
          bookingDate: selectedDate,
          startTime: selectedSlot,
          clientName,
          clientEmail,
          topic: bookingTopic,
          paymentId
        })
      });
      setBookingSuccess(res.booking);
      const refreshed = await apiFetch(`/api/consultants/${c.id}/slots?date=${selectedDate}`);
      setSlots(refreshed.slots || []);
      setSelectedSlot('');
    } catch (err) {
      setBookingError(err.message);
    }
  };

  const handleBookSubmit = (e) => {
    e.preventDefault();
    setBookingError('');
    if (!selectedSlot) {
      setBookingError('Please select an available time slot first.');
      return;
    }
    if (c.consultationFee > 0) {
      setCheckoutOpen(true);
    } else {
      executeBooking(null);
    }
  };

  const sendDirectMessage = async (e) => {
    e.preventDefault();
    setChatNotice('');
    try {
      const res = await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ consultantId: c.id, body: chatBody })
      });
      setChatMessages((prev) => [...prev, res.message]);
      setChatBody('');
    } catch (err) {
      setChatNotice(err.message);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewStatus('');
    try {
      await apiFetch(`/api/consultants/${c.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment })
      });
      setReviewComment('');
      setReviewStatus('Review published.');
      await loadProfile();
    } catch (err) {
      setReviewStatus(err.message);
    }
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-slate-600">Loading consultant profile...</div>;
  }
  if (!c) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-red-700">Consultant profile not found.</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-slate-900">Home</Link>
        <span>›</span>
        <Link to="/consultants" className="hover:text-slate-900">Consultants</Link>
        {c.subCategories[0] && (
          <>
            <span>›</span>
            <Link to={`/consultants?subCategory=${encodeURIComponent(c.subCategories[0])}`} className="hover:text-slate-900">
              {c.subCategories[0]}
            </Link>
          </>
        )}
        <span>›</span>
        <span className="text-slate-900 font-semibold">{c.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Profile Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Dynamic Profile Hero Card */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg bg-slate-900 text-white font-bold text-xl flex items-center justify-center shrink-0">
                  {c.avatarInitials}
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold text-slate-900">{c.name}</h1>
                    <TierBadge tier={c.tier} size="md" />
                  </div>
                  <p className="text-base font-semibold text-slate-800">{c.headline}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">{c.roleType}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {c.locationCity ? `${c.locationCity}, ` : ''}{c.locationCountry} · {c.timezone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5" />
                      {c.languagesSpoken.join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 sm:text-right shrink-0">
                <span className="block text-xs text-slate-500">Hourly Rate Range</span>
                <span className="block text-xl font-bold text-slate-900">
                  ${c.hourlyMin}–${c.hourlyMax}/hr
                </span>
                <span className="block text-xs font-medium text-teal-800 mt-0.5">
                  {c.completedProjects} completed projects · {c.avgRating > 0 ? `${c.avgRating.toFixed(1)} ★` : 'New'}
                </span>
              </div>
            </div>

            {/* Verification Links (GitHub & LinkedIn) */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
              {c.githubUrl ? (
                <a
                  href={c.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 text-white px-3 py-1.5 rounded-md hover:bg-slate-800"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>GitHub Verified</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">GitHub link pending</span>
              )}

              {c.linkedinUrl ? (
                <a
                  href={c.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-700 text-white px-3 py-1.5 rounded-md hover:bg-blue-800"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  <span>LinkedIn Verified</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">LinkedIn link pending</span>
              )}

              {c.profileVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Identity & Engineering Track Verified
                </span>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                  Technical Advisory Overview
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">{c.bio}</p>
              </div>

              {c.documentationStandards && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 mb-1">
                    <FileCheck2 className="w-4 h-4 text-teal-700" />
                    <span>Documentation & Offboarding Standards</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{c.documentationStandards}</p>
                </div>
              )}

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">
                  Categories & Core Stack
                </h2>
                <div className="flex flex-wrap gap-2">
                  {c.subCategories.map((sc) => (
                    <span key={sc} className="text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 px-2.5 py-1 rounded">
                      {sc}
                    </span>
                  ))}
                  {c.subSubCategories.map((ssc) => (
                    <span key={ssc} className="text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-1 rounded">
                      {ssc}
                    </span>
                  ))}
                  {c.skills.map((sk) => (
                    <span key={sk} className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Work Portfolios */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-700" />
              <h2 className="text-lg font-bold text-slate-900">Work Portfolios & Past Implementations</h2>
            </div>

            {data.portfolios.length === 0 ? (
              <p className="text-sm text-slate-500">No portfolio case entries added yet.</p>
            ) : (
              <div className="space-y-4">
                {data.portfolios.map((p) => (
                  <div key={p.id} className="border border-slate-200 rounded-md p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                      {p.client_type && (
                        <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                          {p.client_type}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{p.summary}</p>
                    {p.architecture_outcome && (
                      <p className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-2 rounded">
                        Outcome: {p.architecture_outcome}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {p.techStack.map((t) => (
                          <span key={t} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                      {p.project_url && (
                        <a
                          href={p.project_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Repository / Spec</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Direct Messaging Panel (Premium / Paid Tiers Only) */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-700" />
                <h2 className="text-lg font-bold text-slate-900">Direct Messaging</h2>
              </div>
              <TierBadge tier={c.tier} />
            </div>

            {!c.directChatEnabled ? (
              <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-start gap-3">
                <Lock className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900">
                    Direct Messaging Disabled for Free Members (Tier 1)
                  </p>
                  <p>
                    Clients can directly message Tier 2 (Verified), Tier 3 (Premium), and Tier 4 (Exclusive Partner) consultants. You can still book a scheduled consultation slot with {c.name} in the booking panel.
                  </p>
                </div>
              </div>
            ) : !user ? (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4 text-xs text-blue-900 flex items-center justify-between gap-4">
                <span>Sign in as a Client to message {c.name} directly about your project requirements.</span>
                <Link to="/login" className="bg-blue-700 text-white font-semibold px-3 py-1.5 rounded shrink-0">
                  Sign In
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 max-h-60 overflow-y-auto space-y-2">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-slate-500">No messages yet. Start a direct thread below.</p>
                  ) : (
                    chatMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded text-xs ${
                          m.sender_user_id === user.id
                            ? 'bg-blue-700 text-white ml-8'
                            : 'bg-white border border-slate-200 text-slate-800 mr-8'
                        }`}
                      >
                        <div className="font-bold mb-0.5">{m.sender_name}</div>
                        <div>{m.body}</div>
                      </div>
                    ))
                  )}
                </div>
                {chatNotice && <p className="text-xs text-red-700 font-medium">{chatNotice}</p>}
                <form onSubmit={sendDirectMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={chatBody}
                    onChange={(e) => setChatBody(e.target.value)}
                    placeholder={`Message ${c.name} about your project...`}
                    className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!chatBody.trim()}
                    className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-md"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* Verified Client Ratings & Reviews */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Verified Client Ratings & Reviews ({data.reviews.length})
            </h2>
            <div className="space-y-3">
              {data.reviews.map((r) => (
                <div key={r.id} className="border border-slate-200 rounded-md p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <span className="text-sm font-bold text-slate-900">{r.client_name}</span>
                      {r.company_name && (
                        <span className="text-xs text-slate-500 ml-2">· {r.company_name}</span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {r.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{r.comment}</p>
                </div>
              ))}
            </div>

            {user ? (
              <form onSubmit={submitReview} className="border-t border-slate-200 pt-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Leave a Verified Review</h3>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-700">Rating:</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="border border-slate-300 rounded px-2.5 py-1 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Describe architectural guidance, communication, and documentation quality..."
                  className="w-full border border-slate-300 rounded-md p-2.5 text-sm"
                />
                {reviewStatus && <p className="text-xs text-teal-800 font-semibold">{reviewStatus}</p>}
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-md"
                >
                  Submit Review
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                <Link to="/login" className="text-blue-700 font-semibold hover:underline">Sign in</Link> to submit a verified client review.
              </p>
            )}
          </section>
        </div>

        {/* Right Sidebar: Calendly-Style Booking + Banner #3 */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Book a Consultation</h2>
                <p className="text-xs text-slate-500">
                  {c.weeklySchedule?.slotMinutes || 45}-min session · {c.timezone}
                </p>
              </div>
              <span className="text-lg font-bold text-blue-700">${c.consultationFee}</span>
            </div>

            {bookingSuccess ? (
              <div className="bg-teal-50 border border-teal-200 rounded-md p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-teal-900 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Consultation Confirmed</span>
                </div>
                <p className="text-xs text-teal-900">
                  Booked for <strong>{bookingSuccess.booking_date}</strong> at{' '}
                  <strong>{bookingSuccess.start_time} – {bookingSuccess.end_time}</strong> ({bookingSuccess.timezone}).
                </p>
                <div className="bg-white border border-teal-200 rounded p-2.5 text-xs">
                  <span className="block text-slate-500 font-medium">Meeting Link:</span>
                  <span className="inline-flex items-center gap-1 font-mono text-blue-700 break-all">
                    <Video className="w-3.5 h-3.5 shrink-0" />
                    {bookingSuccess.meeting_link}
                  </span>
                </div>
                <p className="text-[11px] text-teal-800">
                  Confirmation emails with the meeting link have been sent to both {bookingSuccess.client_email} and {c.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setBookingSuccess(null)}
                  className="w-full bg-slate-900 text-white text-xs font-semibold py-2 rounded"
                >
                  Book Another Slot
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="space-y-3.5">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-700" />
                    <span>1. Pick a Date</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={selectedDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-700" />
                    <span>2. Choose a Time ({c.timezone})</span>
                  </label>
                  {slots.length === 0 ? (
                    <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded p-2.5">
                      No open slots on {selectedDate}. Try another weekday.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5 max-h-44 overflow-y-auto">
                      {slots.map((s) => (
                        <button
                          key={s.startTime}
                          type="button"
                          onClick={() => setSelectedSlot(s.startTime)}
                          className={`py-1.5 px-2 text-xs font-semibold rounded border transition-colors ${
                            selectedSlot === s.startTime
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-blue-700'
                          }`}
                        >
                          {s.startTime}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Full name"
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Email</label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Session Topic</label>
                  <input
                    type="text"
                    required
                    value={bookingTopic}
                    onChange={(e) => setBookingTopic(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                {bookingError && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded p-2">
                    {bookingError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!selectedSlot}
                  className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-md transition-colors"
                >
                  {c.consultationFee > 0
                    ? `Pay $${c.consultationFee} & Book Call`
                    : 'Confirm Free Call'}
                </button>
              </form>
            )}
          </div>

          {/* Banner Space #3 */}
          <BannerSlot slotKey="detail_sidebar_banner" compact />
        </aside>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Consultation with ${c.name}`}
        description={`${selectedDate} at ${selectedSlot} (${c.timezone}) — ${bookingTopic}`}
        purpose="consultation_booking"
        amountUsd={c.consultationFee}
        referenceId={`consultant:${c.id}`}
        metadata={{ consultantId: c.id, bookingDate: selectedDate, startTime: selectedSlot }}
        onSuccess={async (payment) => {
          await executeBooking(payment.id);
        }}
      />
    </div>
  );
}

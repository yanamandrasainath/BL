import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Lock, Send, Video, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { CheckoutModal } from '../CheckoutModal';
import { TierBadge } from '../TierBadge';

export function MyBookingsSection({ onRefreshOverview }) {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newOpen, setNewOpen] = useState(false);
  const [consultantId, setConsultantId] = useState('');
  const [bookingDate, setBookingDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [topic, setTopic] = useState('Architecture & Stack Consultation');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        apiFetch('/api/bookings'),
        apiFetch('/api/consultants')
      ]);
      setBookings(bRes.items || []);
      setConsultants(cRes.items || []);
      if (!consultantId && cRes.items?.length) {
        setConsultantId(String(cRes.items[0].id));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const fetchSlots = async (cid, d, target = 'new') => {
    if (!cid || !d) return;
    const res = await apiFetch(`/api/consultants/${cid}/slots?date=${d}`);
    if (target === 'new') {
      setSlots(res.slots || []);
      setSelectedSlot(res.slots?.[0]?.startTime || '');
    } else {
      setRescheduleSlots(res.slots || []);
      setRescheduleTime(res.slots?.[0]?.startTime || '');
    }
  };

  useEffect(() => {
    if (newOpen && consultantId) {
      fetchSlots(consultantId, bookingDate, 'new');
    }
  }, [newOpen, consultantId, bookingDate]);

  const activeConsultant = consultants.find((c) => String(c.id) === String(consultantId));

  const finalizeBooking = async (paymentId = null) => {
    await apiFetch('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        consultantId: Number(consultantId),
        bookingDate,
        startTime: selectedSlot,
        clientName: user?.name || 'Business Owner',
        clientEmail: user?.email || '',
        topic,
        paymentId
      })
    });
    setNewOpen(false);
    setNotice('Consultation booked and email confirmation sent to both parties.');
    await loadData();
    if (onRefreshOverview) onRefreshOverview();
  };

  const handleBookSubmit = async () => {
    if (!activeConsultant || !selectedSlot) return;
    if (activeConsultant.consultationFee > 0) {
      setCheckoutOpen(true);
    } else {
      await finalizeBooking(null);
    }
  };

  const handleCancel = async (id) => {
    await apiFetch(`/api/client/bookings/${id}/cancel`, { method: 'PATCH' });
    setNotice('Booking cancelled.');
    await loadData();
    if (onRefreshOverview) onRefreshOverview();
  };

  const handleRescheduleSave = async () => {
    if (!rescheduleTarget || !rescheduleDate || !rescheduleTime) return;
    await apiFetch(`/api/client/bookings/${rescheduleTarget.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ bookingDate: rescheduleDate, startTime: rescheduleTime })
    });
    setRescheduleTarget(null);
    setNotice('Consultation rescheduled and email confirmation sent.');
    await loadData();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Bookings</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Schedule consultations on open consultant slots, launch meeting links, reschedule, or review past appointments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen(!newOpen)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
        >
          <Calendar className="w-4 h-4" />
          <span>{newOpen ? 'Close Booking Form' : 'Book Consultation'}</span>
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notice}</span>
        </div>
      )}

      {newOpen && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
          <h3 className="text-base font-bold text-slate-900">Schedule a New Consultation</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Consultant</label>
              <select
                value={consultantId}
                onChange={(e) => setConsultantId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              >
                {consultants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (${c.consultationFee} · {c.timezone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Open Time Slots</label>
              {slots.length === 0 ? (
                <p className="text-xs text-amber-700">No open slots on this date.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((s) => (
                    <button
                      key={s.startTime}
                      type="button"
                      onClick={() => setSelectedSlot(s.startTime)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold border ${
                        selectedSlot === s.startTime
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-800 border-slate-300'
                      }`}
                    >
                      {s.startTime}–{s.endTime}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={!selectedSlot}
            onClick={handleBookSubmit}
            className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-50"
          >
            {activeConsultant?.consultationFee > 0
              ? `Pay $${activeConsultant.consultationFee} & Confirm`
              : 'Confirm Booking'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Loading bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No bookings yet. Click "Book Consultation" to schedule your first session.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{b.consultant_name}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                      b.status === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : b.status === 'completed'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{b.topic}</p>
                <p className="text-xs text-slate-700 mt-1">
                  <strong>{b.booking_date}</strong> · {b.start_time}–{b.end_time} ({b.timezone}) · Fee: ${b.fee_amount}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status !== 'cancelled' && (
                  <a
                    href={b.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Meeting Link</span>
                  </a>
                )}
                {b.status === 'confirmed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(b);
                        setRescheduleDate(b.booking_date);
                        fetchSlots(b.consultant_id, b.booking_date, 'reschedule');
                      }}
                      className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(b.id)}
                      className="px-3 py-1.5 rounded-md border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rescheduleTarget && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Reschedule — {rescheduleTarget.consultant_name}
              </h3>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Date</label>
              <input
                type="date"
                value={rescheduleDate}
                onChange={(e) => {
                  setRescheduleDate(e.target.value);
                  fetchSlots(rescheduleTarget.consultant_id, e.target.value, 'reschedule');
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {rescheduleSlots.map((s) => (
                <button
                  key={s.startTime}
                  type="button"
                  onClick={() => setRescheduleTime(s.startTime)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold border ${
                    rescheduleTime === s.startTime
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-800 border-slate-300'
                  }`}
                >
                  {s.startTime}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={!rescheduleTime}
              onClick={handleRescheduleSave}
              className="w-full py-2 rounded-md bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              Confirm New Time
            </button>
          </div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Consultation with ${activeConsultant?.name || ''}`}
        description={`Confirm ${bookingDate} at ${selectedSlot}`}
        purpose="consultation_booking"
        amountUsd={activeConsultant?.consultationFee || 0}
        referenceId={String(consultantId)}
        onSuccess={(p) => finalizeBooking(p.id)}
      />
    </div>
  );
}

export function MessagesSection({ preselectedConsultantId, onRefreshOverview }) {
  const { user } = useAuth();
  const [consultants, setConsultants] = useState([]);
  const [selectedId, setSelectedId] = useState(preselectedConsultantId || null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const loadConsultantsAndMessages = async (cid) => {
    const [cRes, mRes] = await Promise.all([
      apiFetch('/api/consultants'),
      apiFetch(`/api/messages${cid ? `?consultantId=${cid}` : ''}`)
    ]);
    const list = cRes.items || [];
    setConsultants(list);
    setMessages(mRes.items || []);
    if (!cid && list.length > 0) {
      setSelectedId(list[0].id);
    }
  };

  useEffect(() => {
    loadConsultantsAndMessages(selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (preselectedConsultantId) setSelectedId(preselectedConsultantId);
  }, [preselectedConsultantId]);

  const activeConsultant = consultants.find((c) => Number(c.id) === Number(selectedId));

  const handleSend = async (e) => {
    e.preventDefault();
    if (!selectedId || !body.trim()) return;
    setError('');
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ consultantId: Number(selectedId), body })
      });
      setBody('');
      await loadConsultantsAndMessages(selectedId);
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setError(err.message || 'Unable to send message.');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[460px]">
      <div className="border-b md:border-b-0 md:border-r border-slate-200 p-4 space-y-2 bg-slate-50">
        <h2 className="text-base font-bold text-slate-900">Consultants</h2>
        <p className="text-xs text-slate-500">
          Direct chat is unlocked for Tier 2+ paid consultants; Tier 1 Free consultants cannot use direct chat.
        </p>
        <div className="space-y-1.5 pt-2 max-h-[360px] overflow-y-auto">
          {consultants.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedId(c.id);
                setError('');
              }}
              className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                Number(selectedId) === Number(c.id)
                  ? 'bg-white border-blue-700 shadow-xs'
                  : 'bg-white/70 border-slate-200 hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-slate-900">{c.name}</span>
                {!c.directChatEnabled && <Lock className="w-3.5 h-3.5 text-slate-400" />}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Tier {c.tier} · {c.tierBadge}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="md:col-span-2 flex flex-col justify-between p-5">
        <div>
          {activeConsultant && (
            <div className="pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{activeConsultant.name}</h3>
                <p className="text-xs text-slate-600">{activeConsultant.headline}</p>
              </div>
              <TierBadge tier={activeConsultant.tier} />
            </div>
          )}

          {activeConsultant && !activeConsultant.directChatEnabled && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                Direct messaging is disabled for Tier 1 (Standard Free) consultants per platform membership rules. Choose a Tier 2+ Verified/Premium consultant or create a lead via Get Matched.
              </span>
            </div>
          )}

          {error && (
            <div className="mt-3 p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="mt-4 space-y-3 max-h-[280px] overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No messages in this conversation yet.
              </p>
            ) : (
              messages.map((m) => {
                const mine = m.sender_user_id === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-lg text-sm max-w-[85%] ${
                      mine
                        ? 'ml-auto bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    <p className="text-[11px] opacity-75 mb-0.5">
                      {m.sender_name} · {new Date(m.created_at).toLocaleString()}
                    </p>
                    <p>{m.body}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <form onSubmit={handleSend} className="mt-4 pt-3 border-t border-slate-200 flex gap-2">
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            disabled={activeConsultant && !activeConsultant.directChatEnabled}
            placeholder={
              activeConsultant && !activeConsultant.directChatEnabled
                ? 'Direct chat locked on Tier 1 Free plan'
                : 'Write a message to agree scope...'
            }
            className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={activeConsultant && !activeConsultant.directChatEnabled}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}

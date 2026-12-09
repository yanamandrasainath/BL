import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Plus, Trash2, Video, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const DAYS = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday']
];

export function AvailabilityScheduleSection() {
  const [timezone, setTimezone] = useState('America/New_York');
  const [schedule, setSchedule] = useState(null);
  const [newUnavailable, setNewUnavailable] = useState('');
  const [newHoliday, setNewHoliday] = useState('');
  const [newBreak, setNewBreak] = useState({ start: '13:00', end: '14:00' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch('/api/expert/profile').then((res) => {
      const p = res.profile;
      setTimezone(p.timezone || 'America/New_York');
      const ws = p.weeklySchedule || {};
      setSchedule({
        slotMinutes: ws.slotMinutes || 45,
        bufferMinutes: ws.bufferMinutes ?? 15,
        maxBookingsPerDay: ws.maxBookingsPerDay ?? 5,
        breaks: Array.isArray(ws.breaks) ? ws.breaks : [],
        unavailableDates: Array.isArray(ws.unavailableDates) ? ws.unavailableDates : [],
        holidays: Array.isArray(ws.holidays) ? ws.holidays : [],
        mon: ws.mon || { enabled: true, start: '09:00', end: '17:00' },
        tue: ws.tue || { enabled: true, start: '09:00', end: '17:00' },
        wed: ws.wed || { enabled: true, start: '09:00', end: '17:00' },
        thu: ws.thu || { enabled: true, start: '09:00', end: '17:00' },
        fri: ws.fri || { enabled: true, start: '09:00', end: '17:00' },
        sat: ws.sat || { enabled: false, start: '10:00', end: '14:00' },
        sun: ws.sun || { enabled: false, start: '10:00', end: '14:00' }
      });
    });
  }, []);

  if (!schedule) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading Calendly-style schedule settings...
      </div>
    );
  }

  const saveSchedule = async (e) => {
    e.preventDefault();
    setSaved(false);
    await apiFetch('/api/expert/availability', {
      method: 'PUT',
      body: JSON.stringify({ timezone, weeklySchedule: schedule })
    });
    setSaved(true);
  };

  return (
    <form onSubmit={saveSchedule} className="space-y-6 text-sm">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-teal-700" />
          <span>Availability & Schedule (Calendly-Style)</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Configure working hours, timezone, break windows, unavailable dates, holidays, consultation duration, buffer time, and daily booking caps.
        </p>
      </div>

      {saved && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Availability schedule saved. Live booking slots automatically updated.</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="Europe/Berlin">Europe/Berlin (CET)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Duration</label>
            <select
              value={schedule.slotMinutes}
              onChange={(e) => setSchedule({ ...schedule, slotMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={90}>90 minutes</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Buffer Between Meetings</label>
            <select
              value={schedule.bufferMinutes}
              onChange={(e) => setSchedule({ ...schedule, bufferMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value={0}>0 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Max Bookings Per Day</label>
            <input
              type="number"
              min={1}
              max={20}
              value={schedule.maxBookingsPerDay}
              onChange={(e) => setSchedule({ ...schedule, maxBookingsPerDay: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Working Days */}
        <div className="space-y-2.5 pt-3 border-t border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Weekly Working Days & Hours</h3>
          {DAYS.map(([key, label]) => {
            const cfg = schedule[key] || { enabled: false, start: '09:00', end: '17:00' };
            return (
              <div key={key} className="grid grid-cols-1 sm:grid-cols-4 items-center gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <label className="flex items-center gap-2 font-semibold text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.enabled)}
                    onChange={(e) => setSchedule({ ...schedule, [key]: { ...cfg, enabled: e.target.checked } })}
                  />
                  <span>{label}</span>
                </label>
                <input
                  type="time"
                  disabled={!cfg.enabled}
                  value={cfg.start}
                  onChange={(e) => setSchedule({ ...schedule, [key]: { ...cfg, start: e.target.value } })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs disabled:opacity-50"
                />
                <input
                  type="time"
                  disabled={!cfg.enabled}
                  value={cfg.end}
                  onChange={(e) => setSchedule({ ...schedule, [key]: { ...cfg, end: e.target.value } })}
                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs disabled:opacity-50"
                />
                <span className="text-xs text-slate-500">
                  {cfg.enabled ? 'Open for booking' : 'Unavailable'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Breaks, Unavailable Dates, Holidays */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200">
          <div className="p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="text-xs font-bold text-slate-800">Daily Break Times</h4>
            {schedule.breaks.map((br, i) => (
              <div key={i} className="flex items-center justify-between text-xs bg-slate-50 px-2 py-1 rounded">
                <span>{br.start} – {br.end}</span>
                <button
                  type="button"
                  onClick={() => setSchedule({ ...schedule, breaks: schedule.breaks.filter((_, idx) => idx !== i) })}
                  className="text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-1">
              <input type="time" value={newBreak.start} onChange={(e) => setNewBreak({ ...newBreak, start: e.target.value })} className="px-1.5 py-1 border rounded text-xs" />
              <input type="time" value={newBreak.end} onChange={(e) => setNewBreak({ ...newBreak, end: e.target.value })} className="px-1.5 py-1 border rounded text-xs" />
              <button
                type="button"
                onClick={() => setSchedule({ ...schedule, breaks: [...schedule.breaks, newBreak] })}
                className="px-2 py-1 bg-slate-900 text-white rounded text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="text-xs font-bold text-slate-800">Unavailable Dates</h4>
            {schedule.unavailableDates.map((d) => (
              <div key={d} className="flex items-center justify-between text-xs bg-slate-50 px-2 py-1 rounded">
                <span>{d}</span>
                <button
                  type="button"
                  onClick={() => setSchedule({ ...schedule, unavailableDates: schedule.unavailableDates.filter((x) => x !== d) })}
                  className="text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-1">
              <input type="date" value={newUnavailable} onChange={(e) => setNewUnavailable(e.target.value)} className="flex-1 px-2 py-1 border rounded text-xs" />
              <button
                type="button"
                onClick={() => {
                  if (!newUnavailable) return;
                  setSchedule({ ...schedule, unavailableDates: [...schedule.unavailableDates, newUnavailable] });
                  setNewUnavailable('');
                }}
                className="px-2 py-1 bg-slate-900 text-white rounded text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-slate-200 space-y-2">
            <h4 className="text-xs font-bold text-slate-800">Holidays</h4>
            {schedule.holidays.map((d) => (
              <div key={d} className="flex items-center justify-between text-xs bg-slate-50 px-2 py-1 rounded">
                <span>{d}</span>
                <button
                  type="button"
                  onClick={() => setSchedule({ ...schedule, holidays: schedule.holidays.filter((x) => x !== d) })}
                  className="text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-1">
              <input type="date" value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} className="flex-1 px-2 py-1 border rounded text-xs" />
              <button
                type="button"
                onClick={() => {
                  if (!newHoliday) return;
                  setSchedule({ ...schedule, holidays: [...schedule.holidays, newHoliday] });
                  setNewHoliday('');
                }}
                className="px-2 py-1 bg-slate-900 text-white rounded text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <button type="submit" className="px-6 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold">
          Save Availability Settings
        </button>
      </div>
    </form>
  );
}

export function ExpertBookingsSection({ onRefreshOverview }) {
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({});
  const [filter, setFilter] = useState('all');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/bookings');
    setBookings(res.items || []);
    setSummary(res.summary || {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    await apiFetch(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const saveReschedule = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/expert/bookings/${rescheduleTarget.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ bookingDate: rescheduleDate, startTime: rescheduleTime })
    });
    setRescheduleTarget(null);
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const filtered = bookings.filter((b) => filter === 'all' || b.status === filter);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-teal-700" />
          <span>Consultation Bookings & Report</span>
        </h2>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500">Total Bookings</span>
            <p className="text-lg font-bold text-slate-900">{summary.totalBookings || 0}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500">Confirmed</span>
            <p className="text-lg font-bold text-slate-900">{summary.confirmedCount || 0}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500">Completed</span>
            <p className="text-lg font-bold text-slate-900">{summary.completedCount || 0}</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500">Consultation Revenue</span>
            <p className="text-lg font-bold text-slate-900">${summary.totalRevenue || 0}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {['all', 'confirmed', 'completed', 'cancelled'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize border ${
                filter === f ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No bookings in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900">{b.client_name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold capitalize">
                    {b.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{b.client_email} · {b.topic}</p>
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
                    <span>Join Link</span>
                  </a>
                )}
                {b.status === 'confirmed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, 'completed')}
                      className="px-3 py-1.5 rounded-md bg-teal-700 text-white text-xs font-semibold"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(b);
                        setRescheduleDate(b.booking_date);
                        setRescheduleTime(b.start_time);
                      }}
                      className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, 'cancelled')}
                      className="px-3 py-1.5 rounded-md border border-red-200 text-red-600 text-xs font-semibold"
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
          <form onSubmit={saveReschedule} className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Reschedule Consultation</h3>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="date"
              required
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
            <input
              type="time"
              required
              value={rescheduleTime}
              onChange={(e) => setRescheduleTime(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
            />
            <button type="submit" className="w-full py-2 rounded-md bg-teal-700 text-white text-sm font-semibold">
              Confirm & Email Both Parties
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

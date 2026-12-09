import React, { useEffect, useState } from 'react';
import { Calendar, FileCheck2, Lock, ShieldAlert, Target, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export function AdminLeadsSection() {
  const [leads, setLeads] = useState([]);
  const [experts, setExperts] = useState([]);
  const [assignMap, setAssignMap] = useState({});
  const [notice, setNotice] = useState('');

  const load = async () => {
    const [lRes, eRes] = await Promise.all([
      apiFetch('/api/admin/leads'),
      apiFetch('/api/consultants')
    ]);
    setLeads(lRes.items || []);
    setExperts(eRes.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const assignLead = async (leadId) => {
    const cid = assignMap[leadId];
    if (!cid) return;
    await apiFetch(`/api/admin/leads/${leadId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ consultantId: Number(cid) })
    });
    setNotice(`Lead #${leadId} assigned.`);
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-700" />
          <span>Lead Management & AI Match Audit</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Inspect who received each lead (Get Matched / AI / Unlocked), assign leads, or remove spam.
        </p>
      </div>

      {notice && <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{notice}</div>}

      <div className="space-y-3">
        {leads.map((l) => (
          <div key={l.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900 text-sm">{l.title}</p>
                <p className="text-slate-500">Source: {l.source} · {l.contact_name} ({l.contact_email})</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">{l.status}</span>
            </div>

            {l.matches.length > 0 && (
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <strong>Matched Consultants:</strong>{' '}
                {l.matches.map((m) => `${m.consultant_name} (Tier ${m.tier}, ${m.match_source}, ${m.unlocked ? 'Unlocked' : 'Locked'})`).join(' · ')}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <select
                value={assignMap[l.id] || ''}
                onChange={(e) => setAssignMap({ ...assignMap, [l.id]: e.target.value })}
                className="px-2.5 py-1.5 border rounded-md"
              >
                <option value="">Select consultant to assign...</option>
                {experts.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.name} (Tier {ex.tier})</option>
                ))}
              </select>
              <button type="button" onClick={() => assignLead(l.id)} className="px-3 py-1.5 rounded bg-blue-700 text-white font-semibold">
                Assign Lead
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminProposalsSection() {
  const [items, setItems] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/proposals');
    setItems(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id, body) => {
    await apiFetch(`/api/admin/proposals/${id}/moderate`, { method: 'PATCH', body: JSON.stringify(body) });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-blue-700" />
          <span>Proposal Management (Moderation Only)</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Monitor proposals and remove spam/abuse. Admins cannot accept proposals on a client's behalf.
        </p>
      </div>

      <div className="space-y-3">
        {items.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="max-w-xl">
              <p className="font-bold text-slate-900 text-sm">{p.project_title} — {p.consultant_name}</p>
              <p className="text-slate-600 mt-0.5">{p.pitch}</p>
              <p className="text-slate-500 mt-1">Budget: ${p.proposed_budget}/hr · Status: {p.status} {p.flagged ? '· FLAGGED' : ''}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => moderate(p.id, { flagged: !p.flagged })} className="px-3 py-1.5 rounded border border-amber-300 text-amber-800 font-semibold">
                {p.flagged ? 'Unflag' : 'Flag'}
              </button>
              <button type="button" onClick={() => moderate(p.id, { remove: true })} className="p-1.5 rounded border border-red-200 text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBookingsSection() {
  const [bookings, setBookings] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/bookings');
    setBookings(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    await apiFetch(`/api/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-700" />
          <span>Booking Management & Reports</span>
        </h2>
      </div>
      <div className="space-y-2.5">
        {bookings.map((b) => (
          <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-slate-900 text-sm">{b.client_name} ↔ {b.consultant_name}</p>
              <p className="text-slate-600">{b.booking_date} · {b.start_time}–{b.end_time} ({b.timezone}) · Fee: ${b.fee_amount} · Status: <strong>{b.status}</strong></p>
            </div>
            <div className="flex gap-2">
              {b.status === 'confirmed' && (
                <button type="button" onClick={() => updateStatus(b.id, 'cancelled')} className="px-3 py-1 rounded border border-red-200 text-red-600 font-semibold">
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMessagingModerationSection() {
  const [reports, setReports] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/message-reports');
    setReports(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const resolve = async (id, suspendSenderId = null) => {
    await apiFetch(`/api/admin/message-reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved', resolutionNotes: 'Reviewed by Support Admin', suspendSenderId })
    });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-blue-700" />
          <span>Messaging Moderation (Privacy-Guarded)</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          <span>Only reported conversations are visible for moderation, and access is recorded in Audit Logs.</span>
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No reported messages in the moderation queue.
        </div>
      ) : (
        reports.map((r) => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-4 text-xs space-y-2">
            <p className="font-bold text-slate-900">Report #{r.id} ({r.status}) — {r.reason}</p>
            <p className="text-slate-600">Message: {r.reported_message_body}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => resolve(r.id, null)} className="px-3 py-1 rounded bg-slate-900 text-white font-semibold">Resolve</button>
              {r.sender_user_id && (
                <button type="button" onClick={() => resolve(r.id, r.sender_user_id)} className="px-3 py-1 rounded border border-red-300 text-red-700 font-semibold">
                  Suspend Sender Messaging
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

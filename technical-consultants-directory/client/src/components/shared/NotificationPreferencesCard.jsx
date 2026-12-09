import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Lock, Mail } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const PREF_GROUPS = [
  {
    title: 'Account and security',
    items: [
      { key: 'loginAlerts', label: 'Login alerts', locked: false },
      { key: 'passwordChanges', label: 'Password changes (Required security alert)', locked: true },
      { key: 'accountVerification', label: 'Account verification (Required)', locked: true }
    ]
  },
  {
    title: 'Projects and leads',
    items: [
      { key: 'newProjectOpportunities', label: 'New project opportunities', locked: false },
      { key: 'proposalUpdates', label: 'Proposal updates', locked: false },
      { key: 'leadNotifications', label: 'Lead notifications', locked: false },
      { key: 'projectUpdates', label: 'Project updates', locked: false }
    ]
  },
  {
    title: 'Bookings and messages',
    items: [
      { key: 'bookingReminders', label: 'Booking reminders (24h & 30m)', locked: false },
      { key: 'newMessages', label: 'New messages', locked: false },
      { key: 'consultationUpdates', label: 'Consultation updates', locked: false }
    ]
  },
  {
    title: 'Marketing and updates',
    items: [
      { key: 'platformNews', label: 'Platform news', locked: false },
      { key: 'productUpdates', label: 'Product updates', locked: false },
      { key: 'promotionalEmails', label: 'Promotional emails', locked: false }
    ]
  }
];

export default function NotificationPreferencesCard({ accent = 'blue' }) {
  const [prefs, setPrefs] = useState(null);
  const [myEmails, setMyEmails] = useState([]);
  const [savedNotice, setSavedNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/notification-preferences'),
      apiFetch('/api/my-emails')
    ])
      .then(([pRes, eRes]) => {
        setPrefs(pRes.preferences || {});
        setMyEmails(eRes.items || []);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      const res = await apiFetch('/api/notification-preferences', {
        method: 'PUT',
        body: JSON.stringify({ preferences: prefs })
      });
      setPrefs(res.preferences || prefs);
      setSavedNotice('Email notification preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  if (!prefs) return null;

  const btnClass = accent === 'teal'
    ? 'bg-teal-700 hover:bg-teal-800'
    : 'bg-blue-700 hover:bg-blue-800';

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5 text-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BellRing className={`w-4 h-4 ${accent === 'teal' ? 'text-teal-700' : 'text-blue-700'}`} />
            <span>Notification Preferences</span>
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Control which optional activity emails are delivered to your Gmail inbox. Essential security and billing notices remain enabled.
          </p>
        </div>

        {savedNotice && (
          <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {PREF_GROUPS.map((group) => (
            <div key={group.title} className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="font-bold text-slate-900">{group.title}</p>
              {group.items.map((item) => (
                <label
                  key={item.key}
                  className={`flex items-center justify-between gap-2 ${item.locked ? 'text-slate-500 cursor-not-allowed' : 'text-slate-800 cursor-pointer'}`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      disabled={item.locked}
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.locked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                </label>
              ))}
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className={`px-4 py-2 rounded-md text-white text-xs font-semibold disabled:opacity-60 ${btnClass}`}
        >
          {saving ? 'Saving...' : 'Save Notification Preferences'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Mail className={`w-4 h-4 ${accent === 'teal' ? 'text-teal-700' : 'text-blue-700'}`} />
          <span>Recent Emails Dispatched to Your Account ({myEmails.length})</span>
        </h3>
        {myEmails.length === 0 ? (
          <p className="text-slate-500">No emails recorded for your account yet.</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {myEmails.slice(0, 12).map((m) => (
              <div key={m.id} className="p-2.5 rounded border border-slate-200 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{m.subject}</p>
                  <p className="text-[11px] text-slate-500">Template: {m.template_key}</p>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded font-semibold ${
                    m.status === 'smtp_sent' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {m.status}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-0.5">{new Date(m.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

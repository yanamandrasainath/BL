import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Eye,
  Lock,
  Mail,
  Palette,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Users
} from 'lucide-react';
import { apiFetch } from '../../lib/api';

const TABS = [
  { id: 'smtp', label: 'Gmail SMTP & Test', icon: Send },
  { id: 'templates', label: 'Templates & Subjects (102)', icon: Mail },
  { id: 'branding', label: 'Email Branding', icon: Palette },
  { id: 'triggers', label: 'Triggers & Scheduling', icon: Clock },
  { id: 'prefs', label: 'User Preferences', icon: Users },
  { id: 'logs', label: 'Logs, Resend & Analytics', icon: BarChart3 }
];

export default function AdminEmailManagement() {
  const [tab, setTab] = useState('smtp');
  const [templates, setTemplates] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [selected, setSelected] = useState(null);
  const [audienceFilter, setAudienceFilter] = useState('all');
  const [templateSearch, setTemplateSearch] = useState('');
  const [newTpl, setNewTpl] = useState({ key: '', subjectOverride: '', introOverride: '' });

  const [smtp, setSmtp] = useState({
    source: 'unconfigured',
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    user: '',
    pass: '',
    from: '',
    passConfigured: false
  });
  const [testEmail, setTestEmail] = useState('');
  const [testTemplateKey, setTestTemplateKey] = useState('signin_congrats');

  const [branding, setBranding] = useState({});
  const [triggers, setTriggers] = useState({ disabledKeys: [] });
  const [schedule, setSchedule] = useState({});
  const [userPrefs, setUserPrefs] = useState([]);
  const [analytics, setAnalytics] = useState({ total: 0, smtpSent: 0, smtpFailed: 0, loggedOnly: 0, totalResends: 0 });
  const [logs, setLogs] = useState([]);
  const [logStatusFilter, setLogStatusFilter] = useState('');
  const [logAudienceFilter, setLogAudienceFilter] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [previewLog, setPreviewLog] = useState(null);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const logQs = new URLSearchParams();
    if (logStatusFilter) logQs.set('status', logStatusFilter);
    if (logAudienceFilter) logQs.set('audience', logAudienceFilter);
    if (logSearch) logQs.set('q', logSearch);

    const [tRes, mRes, sRes] = await Promise.all([
      apiFetch('/api/admin/email-templates'),
      apiFetch(`/api/admin/email-management?${logQs.toString()}`),
      apiFetch('/api/admin/smtp-settings')
    ]);
    const list = tRes.items || [];
    setTemplates(list);
    setDesigns(tRes.designs || []);
    setBranding(mRes.branding || {});
    setTriggers(mRes.triggers || { disabledKeys: [] });
    setSchedule(mRes.schedule || {});
    setAnalytics(mRes.analytics || {});
    setUserPrefs(mRes.userPreferences || []);
    setLogs(mRes.logs || []);
    if (sRes) setSmtp((prev) => ({ ...prev, ...sRes, pass: '' }));

    if (list.length) {
      setSelected((prev) => list.find((item) => item.key === prev?.key) || list[0]);
    }
  };

  useEffect(() => {
    loadAll();
  }, [logStatusFilter, logAudienceFilter]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return templates.filter((t) => {
      if (audienceFilter !== 'all' && t.audience !== audienceFilter) return false;
      if (q && !`${t.key} ${t.title} ${t.category} ${t.designLabel}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [templates, audienceFilter, templateSearch]);

  const saveSmtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await apiFetch('/api/admin/smtp-settings', {
        method: 'PUT',
        body: JSON.stringify({
          host: smtp.host,
          port: Number(smtp.port || 465),
          secure: Number(smtp.port || 465) === 465,
          user: smtp.user,
          pass: smtp.pass,
          from: smtp.from
        })
      });
      setSmtp((prev) => ({ ...prev, ...res, pass: '' }));
      setNotice('Gmail SMTP credentials saved. Every user and admin workflow email will now deliver via Gmail.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const res = await apiFetch('/api/admin/email-test', {
        method: 'POST',
        body: JSON.stringify({ toEmail: testEmail, templateKey: testTemplateKey })
      });
      setNotice(`Test email (${testTemplateKey}) delivered to ${testEmail} (${res.delivery?.messageId || 'sent'}).`);
      await loadAll();
    } catch (err) {
      setError(err.message);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const saveTemplateOverride = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setNotice('');
    await apiFetch(`/api/admin/email-templates/${selected.key}`, {
      method: 'PUT',
      body: JSON.stringify({
        subjectOverride: selected.subjectOverride,
        introOverride: selected.introOverride
      })
    });
    setNotice(`Saved custom subject/intro for "${selected.key}".`);
    await loadAll();
  };

  const createCustomTemplate = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    try {
      const res = await apiFetch('/api/admin/email-templates/custom', {
        method: 'POST',
        body: JSON.stringify(newTpl)
      });
      setNewTpl({ key: '', subjectOverride: '', introOverride: '' });
      setNotice(`Created custom template "${res.key}".`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const saveBranding = async (e) => {
    e.preventDefault();
    setNotice('');
    await apiFetch('/api/admin/email-branding', {
      method: 'PUT',
      body: JSON.stringify(branding)
    });
    setNotice('Email branding updated across all 12 templates and 102 event notifications.');
    await loadAll();
  };

  const toggleOptionalTrigger = async (key, mandatory) => {
    if (mandatory) return;
    const set = new Set(triggers.disabledKeys || []);
    if (set.has(key)) set.delete(key);
    else set.add(key);
    const next = Array.from(set);
    setTriggers({ disabledKeys: next });
    await apiFetch('/api/admin/email-triggers', {
      method: 'PUT',
      body: JSON.stringify({ disabledKeys: next })
    });
  };

  const saveSchedule = async (e) => {
    e.preventDefault();
    setNotice('');
    await apiFetch('/api/admin/email-schedule', {
      method: 'PUT',
      body: JSON.stringify(schedule)
    });
    setNotice('Email reminder timings saved.');
  };

  const runSchedulerNow = async () => {
    setBusy(true);
    setNotice('');
    try {
      const res = await apiFetch('/api/admin/run-email-scheduler', {
        method: 'POST',
        body: JSON.stringify({ forceDigests: true })
      });
      const r = res.report || {};
      setNotice(
        `Scheduler executed: ${r.booking24hSent || 0} 24h meeting reminders, ${r.booking30mSent || 0} 30m reminders, ${r.projectDeadlinesSent || 0} deadline alerts, ${r.incompleteProfilesSent || 0} profile nudges, ${r.digestsSent || 0} admin summaries.`
      );
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async (id) => {
    setNotice('');
    setError('');
    const res = await apiFetch(`/api/admin/email-logs/${id}/resend`, { method: 'POST' });
    if (res.ok) {
      setNotice(`Email #${id} resent cleanly via SMTP.`);
    } else if (res.skipped) {
      setNotice(`Email #${id} resend recorded (Gmail SMTP not configured yet).`);
    } else {
      setError(res.error || `Failed to resend email #${id}`);
    }
    await loadAll();
  };

  const handlePreviewLog = async (id) => {
    const res = await apiFetch(`/api/admin/email-logs/${id}`);
    setPreviewLog(res.email || null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-700" />
              <span>Email & Notification Management</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              12 branded master templates · 40 Company Owner + 47 Technical Expert + 15 Admin events · Automated scheduling & Gmail SMTP delivery
            </p>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
            smtp.passConfigured
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            {smtp.passConfigured ? `Live Gmail SMTP Ready (${smtp.user})` : 'Local Log Mode (Add Gmail App Password)'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                  tab === t.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {notice && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{notice}</div>}
        {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
      </div>

      {/* TAB 1: SMTP & TEST EMAIL */}
      {tab === 'smtp' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form onSubmit={saveSmtp} className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="sm:col-span-2">
              <h3 className="text-sm font-bold text-slate-900">Gmail / SMTP Sender Configuration</h3>
              <p className="text-slate-600 mt-0.5">
                Enter your Gmail address and a 16-character Google App Password (Security → 2-Step Verification → App passwords).
              </p>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SMTP Host</label>
              <input type="text" value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SMTP Port</label>
              <input type="number" value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sender Gmail Address</label>
              <input type="email" value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} placeholder="yourapp@gmail.com" className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Google App Password {smtp.passConfigured ? '(saved — leave blank to keep)' : ''}
              </label>
              <input type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder="16-char Google App Password" className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="block font-semibold text-slate-700 mb-1">From Header</label>
                <input type="text" value={smtp.from} onChange={(e) => setSmtp({ ...smtp, from: e.target.value })} placeholder="StackBridge <yourapp@gmail.com>" className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
              </div>
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-60">
                Save Gmail SMTP
              </button>
            </div>
          </form>

          <form onSubmit={sendTest} className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between text-xs space-y-3">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Send Test Email</h3>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recipient Gmail</label>
                <input type="email" required value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="recipient@gmail.com" className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Event Template to Test</label>
                <select value={testTemplateKey} onChange={(e) => setTestTemplateKey(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
                  <option value="signin_congrats">signin_congrats (Congratulations Sign-In)</option>
                  {templates.map((t) => (
                    <option key={t.key} value={t.key}>{t.key} — {t.title}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-semibold disabled:opacity-60">
              {busy ? 'Sending...' : 'Send Test Email'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: TEMPLATES & SUBJECT LINES */}
      {tab === 'templates' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-2">12 Reusable Branded Master Layouts</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
              {designs.map((d) => (
                <div key={d.key} className="p-2 rounded border border-slate-200 bg-slate-50">
                  <p className="font-bold text-slate-900">{d.label}</p>
                  <p className="text-slate-600 mt-0.5">{d.purpose}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['all', `All (${templates.length})`],
                  ['owner', 'Company Owner (40)'],
                  ['expert', 'Technical Expert (47)'],
                  ['admin', 'Admin (15)']
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAudienceFilter(val)}
                    className={`px-2 py-1 rounded font-semibold ${
                      audienceFilter === val ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search 102 event templates..."
                className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
              />
              <div className="max-h-96 overflow-y-auto space-y-1">
                {filteredTemplates.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSelected(t)}
                    className={`w-full text-left px-2.5 py-2 rounded ${
                      selected?.key === t.key ? 'bg-blue-700 text-white' : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <p className="font-semibold truncate">{t.title}</p>
                    <p className={`text-[10px] truncate ${selected?.key === t.key ? 'text-blue-100' : 'text-slate-500'}`}>
                      {t.key} · {t.designLabel} · {t.defaultTiming}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-5">
              {selected && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{selected.title} ({selected.key})</h3>
                      <p className="text-slate-500">
                        Category: {selected.category} · Master Layout: {selected.designLabel} · Timing: {selected.defaultTiming}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded font-semibold ${selected.mandatory ? 'bg-slate-900 text-white' : 'bg-blue-50 text-blue-700'}`}>
                      {selected.mandatory ? 'Mandatory Transactional' : 'Optional Trigger'}
                    </span>
                  </div>

                  <form onSubmit={saveTemplateOverride} className="space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Subject Line Override (blank uses default)</label>
                      <input
                        type="text"
                        placeholder={selected.previewSubject}
                        value={selected.subjectOverride}
                        onChange={(e) => setSelected({ ...selected, subjectOverride: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Custom Intro Message Override</label>
                      <textarea
                        rows={2}
                        placeholder={selected.defaultIntro || 'Optional custom message paragraph...'}
                        value={selected.introOverride}
                        onChange={(e) => setSelected({ ...selected, introOverride: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-md"
                      />
                    </div>
                    <button type="submit" className="px-4 py-2 rounded bg-blue-700 text-white font-semibold">
                      Save Template Copy
                    </button>
                  </form>

                  <div className="border rounded-lg p-3 bg-slate-50 max-h-80 overflow-y-auto" dangerouslySetInnerHTML={{ __html: selected.previewHtml }} />
                </div>
              )}

              <form onSubmit={createCustomTemplate} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-blue-700" />
                  <span>Create Custom Email Template</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Template Key (e.g. promo_q4_announcement)"
                    value={newTpl.key}
                    onChange={(e) => setNewTpl({ ...newTpl, key: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Subject Line"
                    value={newTpl.subjectOverride}
                    onChange={(e) => setNewTpl({ ...newTpl, subjectOverride: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Body introduction copy..."
                  value={newTpl.introOverride}
                  onChange={(e) => setNewTpl({ ...newTpl, introOverride: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
                <button type="submit" className="px-4 py-2 rounded bg-slate-900 text-white font-semibold">
                  Create Custom Template
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BRANDING */}
      {tab === 'branding' && (
        <form onSubmit={saveBranding} className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Brand Name</label>
            <input type="text" value={branding.brandName || ''} onChange={(e) => setBranding({ ...branding, brandName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Header Tagline</label>
            <input type="text" value={branding.tagline || ''} onChange={(e) => setBranding({ ...branding, tagline: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Logo Image URL (optional)</label>
            <input type="text" value={branding.logoUrl || ''} onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Support Contact Email</label>
            <input type="email" value={branding.supportEmail || ''} onChange={(e) => setBranding({ ...branding, supportEmail: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Header Background Color (Solid Hex)</label>
            <input type="text" value={branding.headerBg || '#0F172A'} onChange={(e) => setBranding({ ...branding, headerBg: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Primary Accent / CTA Button Color</label>
            <input type="text" value={branding.accentColor || '#1D4ED8'} onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Footer Text</label>
            <input type="text" value={branding.footerText || ''} onChange={(e) => setBranding({ ...branding, footerText: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white font-semibold">
              Save Email Branding
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: TRIGGERS & SCHEDULING */}
      {tab === 'triggers' && (
        <div className="space-y-5">
          <form onSubmit={saveSchedule} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Scheduled Reminder & Digest Timing</h3>
              <button
                type="button"
                disabled={busy}
                onClick={runSchedulerNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-semibold disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Run Scheduled Email Sweep Now</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['bookingReminderHoursBefore', 'Booking Reminder (hours before)'],
                ['meetingReminderMinutesBefore', 'Meeting Alert (mins before)'],
                ['membershipReminderDaysBefore', 'Renewal Notice (days before)'],
                ['membershipFinalWarningDaysBefore', 'Final Expiry Alert (days before)'],
                ['featuredReminderDaysBefore', 'Featured Expiry (days before)'],
                ['projectDeadlineDaysBefore', 'Project Deadline (days before)'],
                ['incompleteProfileDaysAfter', 'Incomplete Profile Nudge (days after)']
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label className="block font-semibold text-slate-700 mb-1">{lbl}</label>
                  <input
                    type="number"
                    value={schedule[k] ?? 1}
                    onChange={(e) => setSchedule({ ...schedule, [k]: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
              ))}
            </div>
            <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white font-semibold">
              Save Schedule Settings
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Enable / Disable Email Triggers</h3>
            <p className="text-slate-600">Optional notification events can be paused globally below. Security, verification, and payment triggers stay enforced.</p>
            <div className="max-h-96 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2">
              {templates.map((t) => {
                const disabled = (triggers.disabledKeys || []).includes(t.key);
                return (
                  <label key={t.key} className="p-2.5 rounded border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{t.title} <span className="text-slate-400">({t.audience})</span></p>
                      <p className="text-[10px] text-slate-500">{t.key} · {t.defaultTiming}</p>
                    </div>
                    {t.mandatory ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        <Lock className="w-3 h-3" /> Required
                      </span>
                    ) : (
                      <input
                        type="checkbox"
                        checked={!disabled}
                        onChange={() => toggleOptionalTrigger(t.key, t.mandatory)}
                      />
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: USER NOTIFICATION PREFERENCES */}
      {tab === 'prefs' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900">User Email Notification Preferences ({userPrefs.length} accounts)</h3>
          <div className="space-y-2 max-h-[28rem] overflow-y-auto">
            {userPrefs.map((u) => (
              <div key={u.id} className="p-3 rounded border border-slate-200 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900">{u.name} ({u.role})</p>
                  <p className="text-slate-500">{u.email}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(u.preferences || {}).map(([k, val]) => (
                    <span key={k} className={`px-2 py-0.5 rounded text-[10px] font-semibold ${val ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                      {k}: {val ? 'ON' : 'OFF'}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: DELIVERY LOGS, RESEND & ANALYTICS */}
      {tab === 'logs' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {[
              ['Total Dispatched', analytics.total || 0, 'text-slate-900'],
              ['SMTP Delivered', analytics.smtpSent || 0, 'text-emerald-700'],
              ['Logged Locally', analytics.loggedOnly || 0, 'text-blue-700'],
              ['SMTP Failed', analytics.smtpFailed || 0, 'text-red-700'],
              ['Resend Count', analytics.totalResends || 0, 'text-slate-800']
            ].map(([label, val, cls]) => (
              <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-slate-500">{label}</p>
                <p className={`text-xl font-extrabold mt-1 ${cls}`}>{val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <select value={logStatusFilter} onChange={(e) => setLogStatusFilter(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-md">
                <option value="">All Delivery Statuses</option>
                <option value="smtp_sent">SMTP Delivered</option>
                <option value="sent">Logged Locally</option>
                <option value="smtp_failed">SMTP Failed</option>
              </select>
              <select value={logAudienceFilter} onChange={(e) => setLogAudienceFilter(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-md">
                <option value="">All Audiences</option>
                <option value="owner">Company Owner</option>
                <option value="expert">Technical Expert</option>
                <option value="admin">Admin</option>
              </select>
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search recipient email, template, or subject..."
                className="flex-1 min-w-[200px] px-3 py-1.5 border border-slate-300 rounded-md"
              />
              <button type="button" onClick={loadAll} className="px-3 py-1.5 rounded bg-slate-900 text-white font-semibold">
                Filter
              </button>
            </div>

            {previewLog && (
              <div className="p-4 rounded-lg border border-blue-200 bg-blue-50/40 space-y-2">
                <div className="flex justify-between items-center">
                  <p className="font-bold text-slate-900">Preview: {previewLog.subject} ({previewLog.to_email})</p>
                  <button type="button" onClick={() => setPreviewLog(null)} className="text-blue-700 font-semibold">Close</button>
                </div>
                <div className="border rounded bg-white p-3 max-h-72 overflow-y-auto" dangerouslySetInnerHTML={{ __html: previewLog.html_body }} />
              </div>
            )}

            <div className="space-y-2 max-h-[30rem] overflow-y-auto">
              {logs.map((l) => (
                <div key={l.id} className="p-3 rounded border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      [{l.audience || 'system'}] <strong>{l.template_key}</strong> → {l.to_email}
                    </p>
                    <p className="text-slate-700 mt-0.5">{l.subject}</p>
                    {l.delivery_info && <p className="text-[11px] text-slate-500 mt-0.5">{l.delivery_info} {l.resend_count > 0 ? `· Resent ${l.resend_count}x` : ''}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded font-semibold ${
                      l.status === 'smtp_sent'
                        ? 'bg-emerald-50 text-emerald-700'
                        : l.status === 'smtp_failed'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                    }`}>
                      {l.status}
                    </span>
                    <button type="button" onClick={() => handlePreviewLog(l.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-50 font-semibold">
                      <Eye className="w-3 h-3" /> Preview
                    </button>
                    <button type="button" onClick={() => handleResend(l.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-700 text-white font-semibold hover:bg-blue-800">
                      <RefreshCw className="w-3 h-3" /> Resend
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

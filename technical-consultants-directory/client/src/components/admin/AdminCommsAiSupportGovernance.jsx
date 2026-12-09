import React, { useEffect, useState } from 'react';
import { BarChart3, Bot, CheckCircle2, ClipboardList, Globe, Headphones, Mail, Settings, Shield } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import AdminEmailManagement from './AdminEmailManagement';

export function AdminEmailsSection() {
  return <AdminEmailManagement />;
}

export function AdminAiChatbotSection() {
  const [config, setConfig] = useState(null);
  const [logs, setLogs] = useState([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/settings/ai_config').then((res) => {
      setConfig(res.value || {});
      setLogs(res.aiLogs || []);
    });
  }, []);

  if (!config) return <div className="bg-white border rounded-xl p-6 text-sm text-slate-500">Loading AI configuration...</div>;

  const save = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/settings/ai_config', { method: 'PUT', body: JSON.stringify(config) });
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Bot className="w-5 h-5 text-blue-700" />
          <span>AI Chatbot Management</span>
        </h2>
        {saved && <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">AI configuration saved.</div>}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Welcome Message</label>
          <input type="text" value={config.welcomeMessage || ''} onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">System Guardrails & Matching Instructions</label>
          <textarea rows={3} value={config.systemInstructions || ''} onChange={(e) => setConfig({ ...config, systemInstructions: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Membership Priority Rule</label>
          <input type="text" value={config.priorityRule || ''} onChange={(e) => setConfig({ ...config, priorityRule: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Escalation Support Email</label>
          <input type="email" value={config.escalationEmail || ''} onChange={(e) => setConfig({ ...config, escalationEmail: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
        </div>
        <button type="submit" className="px-5 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">Save AI Rules</button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs">
        <h3 className="text-sm font-bold text-slate-900">AI Usage Logs ({logs.length})</h3>
        {logs.map((l) => (
          <div key={l.id} className="p-2.5 rounded border border-slate-200 flex justify-between">
            <span>"{l.query_text}" → Matched {l.matched_count} experts ({l.status})</span>
            <span className="text-slate-500">{new Date(l.created_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminContactSupportSection() {
  const [contacts, setContacts] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/admin/overview');
    setContacts(res.contacts || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateTicket = async (id, patch) => {
    await apiFetch(`/api/admin/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Headphones className="w-5 h-5 text-blue-700" />
          <span>Contact & Support Enquiries</span>
        </h2>
      </div>
      {contacts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">No support enquiries yet.</div>
      ) : (
        contacts.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 text-sm">{c.name} ({c.email}) — {c.inquiry_type}</span>
              <select
                value={c.status}
                onChange={(e) => updateTicket(c.id, { status: e.target.value })}
                className="px-2.5 py-1 border rounded-md font-semibold"
              >
                {['New', 'Open', 'In Progress', 'Waiting for User', 'Resolved'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <p className="text-slate-700">{c.message}</p>
            <p className="text-slate-500">Role: {c.role} · Source: {c.source_channel} · Urgency: {c.urgency}</p>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminSiteSettingsSection({ settingKey, title }) {
  const [val, setVal] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(false);
    apiFetch(`/api/admin/settings/${settingKey}`).then((res) => setVal(res.value || {}));
  }, [settingKey]);

  if (!val) return <div className="bg-white border rounded-xl p-6 text-sm text-slate-500">Loading settings...</div>;

  const save = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/admin/settings/${settingKey}`, { method: 'PUT', body: JSON.stringify(val) });
    setSaved(true);
  };

  return (
    <form onSubmit={save} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
      <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
        {settingKey === 'seo_settings' ? <Globe className="w-5 h-5 text-blue-700" /> : <Settings className="w-5 h-5 text-blue-700" />}
        <span>{title}</span>
      </h2>
      {saved && (
        <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> Settings saved to database.
        </div>
      )}
      {Object.entries(val).map(([k, v]) => (
        <div key={k}>
          <label className="block text-xs font-semibold text-slate-700 mb-1">{k}</label>
          {typeof v === 'boolean' ? (
            <input
              type="checkbox"
              checked={v}
              onChange={(e) => setVal({ ...val, [k]: e.target.checked })}
            />
          ) : (
            <input
              type="text"
              value={String(v)}
              onChange={(e) => setVal({ ...val, [k]: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          )}
        </div>
      ))}
      <button type="submit" className="px-5 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">
        Save Settings
      </button>
    </form>
  );
}

export function AdminReportsAnalyticsSection({ overview }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-blue-700" />
        <span>Reports & Analytics</span>
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-4 rounded-lg bg-slate-50 border">
          <p className="text-slate-500">User Conversion</p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            {overview?.userStats?.totalExperts || 0} Experts / {overview?.userStats?.totalClients || 0} Clients
          </p>
        </div>
        <div className="p-4 rounded-lg bg-slate-50 border">
          <p className="text-slate-500">Lead Purchases</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{overview?.businessStats?.purchasedLeads || 0} unlocked</p>
        </div>
        <div className="p-4 rounded-lg bg-slate-50 border">
          <p className="text-slate-500">Total Tracked Revenue</p>
          <p className="text-lg font-bold text-slate-900 mt-1">
            ${(overview?.financialStats?.membershipRevenueUsd || 0) + (overview?.financialStats?.leadRevenueUsd || 0) + (overview?.financialStats?.featuredRevenueUsd || 0)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function AdminRolesAndAuditSection({ mode = 'roles' }) {
  const [rolesData, setRolesData] = useState({ roles: [], admins: [] });
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (mode === 'roles') {
      apiFetch('/api/admin/roles').then(setRolesData).catch(() => {});
    } else {
      apiFetch('/api/admin/audit-logs').then((res) => setLogs(res.items || []));
    }
  }, [mode]);

  if (mode === 'audit') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-blue-700" />
          <span>Audit Logs</span>
        </h2>
        <div className="space-y-2 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="p-3 rounded border border-slate-200 flex flex-wrap justify-between gap-2">
              <span>
                <strong>[{l.admin_role}]</strong> {l.admin_email} · <strong>{l.action}</strong> ({l.target_type} #{l.target_id}): {l.details}
              </span>
              <span className="text-slate-500">{new Date(l.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-700" />
          <span>Admin Roles & RBAC Permissions</span>
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        {rolesData.roles.map((r) => (
          <div key={r.key} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="font-bold text-slate-900 text-sm">{r.label} ({r.key})</p>
            <p className="text-slate-600 mt-1">{r.scope}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

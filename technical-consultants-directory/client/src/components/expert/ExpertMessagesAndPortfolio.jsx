import React, { useEffect, useState } from 'react';
import { Award, ExternalLink, Lock, Paperclip, Plus, Send, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export function ExpertMessagesSection({ preselectedClientId, onNavigateSection, onRefreshOverview }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState(preselectedClientId || '');
  const [body, setBody] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [error, setError] = useState('');

  const tier = user?.consultant?.tier || 1;
  const chatEnabled = tier >= 2;

  const load = async () => {
    const [mRes, cRes] = await Promise.all([
      apiFetch('/api/messages'),
      apiFetch('/api/expert/clients')
    ]);
    const msgList = mRes.items || [];
    setMessages(msgList);

    const uniqueClients = new Map();
    for (const c of cRes.items || []) {
      uniqueClients.set(c.client_user_id, { id: c.client_user_id, name: c.client_name, company: c.client_company });
    }
    for (const m of msgList) {
      const otherId = m.sender_user_id === user?.id ? m.recipient_user_id : m.sender_user_id;
      const otherName = m.sender_user_id === user?.id ? m.recipient_name : m.sender_name;
      if (otherId && !uniqueClients.has(otherId)) {
        uniqueClients.set(otherId, { id: otherId, name: otherName, company: 'Client' });
      }
    }
    const list = Array.from(uniqueClients.values());
    setClients(list);
    if (!selectedClientId && list.length > 0) {
      setSelectedClientId(String(list[0].id));
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (preselectedClientId) setSelectedClientId(String(preselectedClientId));
  }, [preselectedClientId]);

  const threadMessages = messages.filter(
    (m) =>
      !selectedClientId ||
      String(m.sender_user_id) === String(selectedClientId) ||
      String(m.recipient_user_id) === String(selectedClientId)
  );

  const handleSend = async (e) => {
    e.preventDefault();
    if (!chatEnabled || !selectedClientId || !body.trim()) return;
    setError('');
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          recipientUserId: Number(selectedClientId),
          body,
          attachmentName,
          attachmentUrl
        })
      });
      setBody('');
      setAttachmentName('');
      setAttachmentUrl('');
      await load();
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setError(err.message || 'Unable to send message.');
    }
  };

  return (
    <div className="space-y-4">
      {!chatEnabled && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Direct Messaging Locked on Tier 1 (Standard Free Plan)</p>
              <p className="text-xs mt-0.5">
                Per BusinessLabs membership rules, direct chat is available to Verified & Premium consultants (Tier 2+). Use Lead Marketplace or Consultation Bookings, or upgrade your membership.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('membership')}
            className="px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold"
          >
            Upgrade Membership
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[440px]">
        <div className="border-b md:border-b-0 md:border-r border-slate-200 p-4 bg-slate-50 space-y-2">
          <h2 className="text-base font-bold text-slate-900">Client Conversations</h2>
          {clients.length === 0 ? (
            <p className="text-xs text-slate-500">No client threads yet.</p>
          ) : (
            <div className="space-y-1.5">
              {clients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedClientId(String(c.id))}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs ${
                    String(selectedClientId) === String(c.id)
                      ? 'bg-white border-teal-700 font-semibold'
                      : 'bg-white/70 border-slate-200'
                  }`}
                >
                  <p className="text-slate-900">{c.name}</p>
                  {c.company && <p className="text-[11px] text-slate-500">{c.company}</p>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-2 flex flex-col justify-between p-5">
          <div>
            {error && (
              <div className="mb-3 p-2.5 rounded bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {threadMessages.length === 0 ? (
                <p className="text-xs text-slate-500 py-10 text-center">
                  No messages in this conversation yet.
                </p>
              ) : (
                threadMessages.map((m) => {
                  const mine = m.sender_user_id === user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-lg text-sm max-w-[85%] ${
                        mine ? 'ml-auto bg-teal-700 text-white' : 'bg-slate-100 text-slate-900'
                      }`}
                    >
                      <p className="text-[11px] opacity-75 mb-0.5">
                        {m.sender_name} · {new Date(m.created_at).toLocaleString()}
                      </p>
                      <p>{m.body}</p>
                      {m.attachment_name && (
                        <a
                          href={m.attachment_url || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs underline opacity-90"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>{m.attachment_name}</span>
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <form onSubmit={handleSend} className="mt-4 pt-3 border-t border-slate-200 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                disabled={!chatEnabled}
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                placeholder="Optional attachment label (e.g. Scope.pdf)"
                className="px-2.5 py-1.5 border border-slate-300 rounded text-xs disabled:bg-slate-100"
              />
              <input
                type="url"
                disabled={!chatEnabled}
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="Optional attachment URL"
                className="px-2.5 py-1.5 border border-slate-300 rounded text-xs disabled:bg-slate-100"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                disabled={!chatEnabled || !selectedClientId}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={chatEnabled ? 'Write a message to your client...' : 'Upgrade to Tier 2+ to reply'}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={!chatEnabled || !selectedClientId}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function ExpertPortfolioSection() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    clientType: '',
    summary: '',
    problemStatement: '',
    techStack: '',
    consultantRole: 'Fractional CTO',
    implementationApproach: '',
    screenshots: '',
    githubLink: '',
    liveLink: '',
    architectureOutcome: ''
  });

  const load = async () => {
    const res = await apiFetch('/api/expert/portfolios');
    setItems(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const addPortfolio = async (e) => {
    e.preventDefault();
    await apiFetch('/api/expert/portfolios', {
      method: 'POST',
      body: JSON.stringify(form)
    });
    setShowForm(false);
    setForm({
      title: '',
      clientType: '',
      summary: '',
      problemStatement: '',
      techStack: '',
      consultantRole: 'Fractional CTO',
      implementationApproach: '',
      screenshots: '',
      githubLink: '',
      liveLink: '',
      architectureOutcome: ''
    });
    await load();
  };

  const removePortfolio = async (id) => {
    await apiFetch(`/api/consultant/portfolios/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Portfolio & Case Studies</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Showcase completed projects, architecture approaches, screenshots, GitHub links, and measurable outcomes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Portfolio Project'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={addPortfolio} className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {[
            ['title', 'Project Name', true],
            ['clientType', 'Client Industry / Type', false],
            ['consultantRole', 'Your Role (e.g. Fractional CTO)', false],
            ['techStack', 'Technologies Used (comma-separated)', false],
            ['githubLink', 'GitHub Link', false],
            ['liveLink', 'Live Project Link', false],
            ['screenshots', 'Screenshot URLs (comma-separated)', false],
            ['architectureOutcome', 'Results & Achievements', false]
          ].map(([key, label, req]) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
              <input
                type="text"
                required={req}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          ))}

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Project Description</label>
            <textarea
              rows={2}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Problem Statement</label>
            <textarea
              rows={2}
              value={form.problemStatement}
              onChange={(e) => setForm({ ...form, problemStatement: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Implementation Approach</label>
            <textarea
              rows={2}
              value={form.implementationApproach}
              onChange={(e) => setForm({ ...form, implementationApproach: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <button type="submit" className="sm:col-span-2 w-full sm:w-auto px-6 py-2.5 rounded-md bg-teal-700 text-white font-semibold">
            Save Portfolio Project
          </button>
        </form>
      )}

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No portfolio projects added yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900">{p.title}</h3>
                    {Boolean(p.featured_by_admin) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-xs font-semibold">
                        <Award className="w-3 h-3" /> Admin Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{p.consultant_role || 'Technical Consultant'} · {p.client_type}</p>
                </div>
                <button type="button" onClick={() => removePortfolio(p.id)} className="text-red-600 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-700">{p.summary}</p>
              {p.problem_statement && <p className="text-xs text-slate-600"><strong>Problem:</strong> {p.problem_statement}</p>}
              {p.implementation_approach && <p className="text-xs text-slate-600"><strong>Approach:</strong> {p.implementation_approach}</p>}
              {p.architecture_outcome && <p className="text-xs text-emerald-800 font-semibold">Outcome: {p.architecture_outcome}</p>}
              <div className="flex flex-wrap gap-3 text-xs pt-1">
                {p.github_link && (
                  <a href={p.github_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                    GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {(p.live_link || p.project_url) && (
                  <a href={p.live_link || p.project_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                    Live Project <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

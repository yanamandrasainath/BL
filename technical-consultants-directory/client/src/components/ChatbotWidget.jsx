import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Check, CheckCircle2, MessageSquare, Send, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from './TierBadge';

export function ChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'init',
      sender: 'bot',
      text: 'Hello. I am the 24/7 StackBridge Directory Assistant. Ask me about platform features, membership tiers, or describe your tech stack, budget, and timeline so I can recommend ranked consultants and send a lead on your behalf.',
      quickPrompts: [
        'Find a Python & AWS Fractional CTO under $170/hr',
        'Find a WordPress WooCommerce consultant',
        'Explain membership tiers and lead fees'
      ]
    }
  ]);

  const [selectedIds, setSelectedIds] = useState([]);
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [leadTitle, setLeadTitle] = useState('');
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadStatus, setLeadStatus] = useState('');

  const sendMessage = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;

    const userMsg = { id: `u_${Date.now()}`, sender: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setSending(true);
    setLeadStatus('');

    try {
      const res = await apiFetch('/api/chatbot/message', {
        method: 'POST',
        body: JSON.stringify({ message: query })
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: 'bot',
          text: res.reply,
          consultants: res.recommendedConsultants || [],
          quickPrompts: res.quickPrompts || [],
          criteria: res.extractedCriteria || {}
        }
      ]);
      if (user) {
        setLeadName((n) => n || user.name);
        setLeadEmail((e) => e || user.email);
        setLeadCompany((c) => c || user.company || '');
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: `err_${Date.now()}`, sender: 'bot', text: `Error: ${err.message}` }
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleSelect = (cid) => {
    setSelectedIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const submitLead = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setSending(true);
    try {
      const lastUserQuery = [...messages].reverse().find((m) => m.sender === 'user')?.text || '';
      const lastBotWithCriteria = [...messages].reverse().find((m) => m.criteria);
      const res = await apiFetch('/api/chatbot/create-lead', {
        method: 'POST',
        body: JSON.stringify({
          consultantIds: selectedIds,
          title: leadTitle || `AI Matched Inquiry: ${lastUserQuery.slice(0, 60)}`,
          description: lastUserQuery,
          skills: lastBotWithCriteria?.criteria?.matchedSkills || [],
          budgetMax: lastBotWithCriteria?.criteria?.maxBudget || 160,
          targetDate: lastBotWithCriteria?.criteria?.targetDate || '',
          contactName: leadName,
          contactEmail: leadEmail,
          companyName: leadCompany
        })
      });
      setLeadFormOpen(false);
      setSelectedIds([]);
      setLeadStatus(
        `Lead #${res.leadId} created and matched directly to: ${res.matchedConsultants.map((c) => c.name).join(', ')}.`
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `lead_${Date.now()}`,
          sender: 'bot',
          text: `Done. Lead #${res.leadId} has been created on your behalf and delivered as a matched lead to ${res.matchedConsultants.map((c) => c.name).join(', ')}. Confirmation notifications have been logged.`
        }
      ]);
    } catch (err) {
      setLeadStatus(`Could not create lead: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-3 rounded-full shadow-lg border border-slate-700 transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Need help? Chat with us</span>
        </button>
      )}

      {open && (
        <div className="w-[360px] sm:w-[410px] h-[560px] max-h-[82vh] bg-white border border-slate-300 rounded-lg shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-blue-700 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold leading-tight">24/7 AI Directory Assistant</p>
                <p className="text-[11px] text-slate-300">Support, Tier Guidance & Lead Matching</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-300 hover:text-white p-1"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.text}
                </div>

                {m.quickPrompts?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {m.quickPrompts.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => sendMessage(qp)}
                        className="text-[11px] bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 rounded px-2 py-1 text-left"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                )}

                {m.consultants?.length > 0 && (
                  <div className="w-full space-y-2 mt-2">
                    {m.consultants.map((c) => {
                      const checked = selectedIds.includes(c.id);
                      return (
                        <div
                          key={c.id}
                          className={`bg-white border rounded-md p-2.5 transition-colors ${
                            checked ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                to={`/consultants/${c.slug}`}
                                onClick={() => setOpen(false)}
                                className="text-xs font-bold text-slate-900 hover:text-blue-700"
                              >
                                {c.name}
                              </Link>
                              <p className="text-[11px] text-slate-600">{c.roleType} · ${c.hourlyMin}–${c.hourlyMax}/hr</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleSelect(c.id)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border ${
                                checked
                                  ? 'bg-blue-700 text-white border-blue-700'
                                  : 'bg-slate-50 text-slate-700 border-slate-300'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                              <span>{checked ? 'Selected' : 'Select'}</span>
                            </button>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <TierBadge tier={c.tier} />
                            <span className="text-[10px] text-slate-500">
                              {c.completedProjects} projects · {c.timezone}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {selectedIds.length > 0 && !leadFormOpen && (
                      <button
                        type="button"
                        onClick={() => setLeadFormOpen(true)}
                        className="w-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold py-2 rounded-md"
                      >
                        Contact {selectedIds.length} Selected Consultant{selectedIds.length > 1 ? 's' : ''} (Create Lead)
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            {leadFormOpen && (
              <form onSubmit={submitLead} className="bg-white border border-teal-300 rounded-md p-3 space-y-2">
                <p className="text-xs font-bold text-slate-900">
                  Create & Route Lead ({selectedIds.length} consultant{selectedIds.length > 1 ? 's' : ''})
                </p>
                <input
                  type="text"
                  required
                  placeholder="Project title (e.g. FastAPI Architecture Audit)"
                  value={leadTitle}
                  onChange={(e) => setLeadTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="Your work email"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Company name (optional)"
                  value={leadCompany}
                  onChange={(e) => setLeadCompany(e.target.value)}
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLeadFormOpen(false)}
                    className="flex-1 bg-slate-100 text-slate-700 text-xs font-semibold py-1.5 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="flex-1 bg-blue-700 text-white text-xs font-semibold py-1.5 rounded"
                  >
                    {sending ? 'Sending...' : 'Send Lead'}
                  </button>
                </div>
              </form>
            )}

            {leadStatus && (
              <div className="flex items-start gap-1.5 bg-teal-50 border border-teal-200 text-teal-900 text-xs p-2.5 rounded">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{leadStatus}</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question or describe your project..."
              className="flex-1 border border-slate-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-blue-700"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white p-2 rounded-md"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

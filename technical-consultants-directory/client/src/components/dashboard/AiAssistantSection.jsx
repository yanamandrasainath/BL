import React, { useState } from 'react';
import { Bot, CheckCircle2, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { TierBadge } from '../TierBadge';

const EXAMPLE_PROMPT =
  'I want to build an e-commerce website that can handle 50,000 users. My budget is ₹2 lakh, and I need technical architecture guidance.';

export function AiAssistantSection({ onRefreshOverview }) {
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Describe your project goals, expected user scale, budget, skills needed, or preferred timezone. I will match you with prioritized Fractional CTOs and create a lead for the consultants you select.',
      recommended: []
    }
  ]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sending, setSending] = useState(false);
  const [creatingLead, setCreatingLead] = useState(false);
  const [leadNotice, setLeadNotice] = useState('');

  const sendMessage = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query) return;
    setMessages((prev) => [...prev, { role: 'user', text: query, recommended: [] }]);
    if (!textOverride) setInput('');
    setSending(true);
    setLeadNotice('');
    try {
      const res = await apiFetch('/api/chatbot/message', {
        method: 'POST',
        body: JSON.stringify({ message: query })
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          recommended: res.recommendedConsultants || []
        }
      ]);
      if ((res.recommendedConsultants || []).length > 0) {
        setSelectedIds([res.recommendedConsultants[0].id]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err.message || 'Unable to reach AI advisor.', recommended: [] }
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleConsultant = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateLead = async (recommendedList) => {
    if (selectedIds.length === 0) return;
    setCreatingLead(true);
    setLeadNotice('');
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.text || '';
    const skills = Array.from(
      new Set(
        recommendedList
          .filter((c) => selectedIds.includes(c.id))
          .flatMap((c) => c.skills || [])
      )
    ).slice(0, 6);

    try {
      const res = await apiFetch('/api/chatbot/create-lead', {
        method: 'POST',
        body: JSON.stringify({
          consultantIds: selectedIds,
          title: `AI Matched Project — ${user?.company || user?.name || 'Client'}`,
          description: lastUserMsg,
          skills,
          preferredTimezone: user?.timezone || 'America/New_York',
          contactName: user?.name || 'Business Owner',
          contactEmail: user?.email || '',
          companyName: user?.company || ''
        })
      });
      setLeadNotice(
        `Lead #${res.leadId} created and matched to: ${res.matchedConsultants
          .map((c) => c.name)
          .join(', ')}. Membership tier lead-unlock rules apply.`
      );
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      setLeadNotice(err.message || 'Failed to create lead.');
    } finally {
      setCreatingLead(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-5 h-5 text-blue-700" />
            <span>AI Consultant Assistant</span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Explain your requirements in plain language. The assistant analyzes budget, scale, skills, and priority tiers, explains matches, and creates a lead on your behalf.
          </p>
        </div>
        <button
          type="button"
          onClick={() => sendMessage(EXAMPLE_PROMPT)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold hover:bg-blue-100"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Try E-Commerce Example</span>
        </button>
      </div>

      <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-xl text-sm ${
              m.role === 'user'
                ? 'bg-blue-700 text-white ml-8'
                : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
            }`}
          >
            <p className="leading-relaxed">{m.text}</p>

            {m.recommended && m.recommended.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {m.recommended.map((c) => {
                  const checked = selectedIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`block p-3.5 rounded-lg border cursor-pointer bg-white transition-colors ${
                        checked ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleConsultant(c.id)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{c.name}</span>
                            <TierBadge tier={c.tier} />
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{c.headline}</p>
                          <p className="text-xs text-blue-800 mt-1 font-medium">
                            Why recommended: {c.whyRecommended}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Rate: ${c.hourlyMin}–${c.hourlyMax}/hr · {c.timezone} · Skills:{' '}
                            {(c.skills || []).join(', ')}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0 || creatingLead}
                    onClick={() => handleCreateLead(m.recommended)}
                    className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {creatingLead
                      ? 'Creating Lead...'
                      : `Contact & Create Lead for ${selectedIds.length} Selected`}
                  </button>
                  <span className="text-xs text-slate-500">
                    Respects consultant membership lead rules.
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {leadNotice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{leadNotice}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 pt-2 border-t border-slate-200"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe project goals, stack, budget, and timeline..."
          className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-md text-sm"
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{sending ? 'Matching...' : 'Ask AI'}</span>
        </button>
      </form>
    </div>
  );
}

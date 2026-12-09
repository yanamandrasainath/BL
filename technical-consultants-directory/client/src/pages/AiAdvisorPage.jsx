import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Calendar,
  Check,
  Code2,
  Lock,
  LogIn,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import { CheckoutModal } from '../components/CheckoutModal';

function AuthGateCard({ defaultMode = 'login', defaultTrack = 'client', onComplete }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(defaultMode);
  const [track, setTrack] = useState(defaultTrack);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [clientData, setClientData] = useState({
    name: '',
    email: '',
    company: '',
    projectDescription: '',
    password: '',
    confirmPassword: ''
  });
  const [expertData, setExpertData] = useState({
    name: '',
    email: '',
    skills: '',
    completedProjects: '0',
    experience: '',
    password: '',
    confirmPassword: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await login(loginData.email, loginData.password);
      if (onComplete) onComplete(u, 'signed in');
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    const src = track === 'client' ? clientData : expertData;
    if (src.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (src.password !== src.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = track === 'client'
        ? {
            role: 'client',
            name: clientData.name,
            email: clientData.email,
            company: clientData.company,
            projectDescription: clientData.projectDescription,
            password: clientData.password,
            confirmPassword: clientData.confirmPassword
          }
        : {
            role: 'consultant',
            name: expertData.name,
            email: expertData.email,
            skills: expertData.skills,
            completedProjects: Number(expertData.completedProjects) || 0,
            experience: expertData.experience,
            password: expertData.password,
            confirmPassword: expertData.confirmPassword
          };
      const u = await register(payload);
      if (onComplete) onComplete(u, 'registered and signed in');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm text-slate-900">
      <div className="flex flex-wrap gap-2 pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={() => { setMode('login'); setError(''); }}
          className={`px-3.5 py-2 rounded-md text-xs font-semibold ${
            mode === 'login' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Existing User Sign In
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setTrack('client'); setError(''); }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold ${
            mode === 'register' && track === 'client'
              ? 'bg-blue-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Want to hire fractional CTO</span>
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setTrack('consultant'); setError(''); }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold ${
            mode === 'register' && track === 'consultant'
              ? 'bg-teal-700 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Want to create technical expert profile</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {mode === 'login' ? (
        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              placeholder="you@company.com"
              value={loginData.email}
              onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              placeholder="Enter password"
              value={loginData.password}
              onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Signing In...' : 'Sign In & Open AI Advisor'}</span>
          </button>
        </form>
      ) : track === 'client' ? (
        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <input type="text" required placeholder="User Name" value={clientData.name} onChange={(e) => setClientData({ ...clientData, name: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="email" required placeholder="Email" value={clientData.email} onChange={(e) => setClientData({ ...clientData, email: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="text" required placeholder="Company Name" value={clientData.company} onChange={(e) => setClientData({ ...clientData, company: e.target.value })} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md" />
          <textarea rows={2} required placeholder="Project Description" value={clientData.projectDescription} onChange={(e) => setClientData({ ...clientData, projectDescription: e.target.value })} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md" />
          <input type="password" required minLength={6} placeholder="Password" value={clientData.password} onChange={(e) => setClientData({ ...clientData, password: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="password" required minLength={6} placeholder="Confirm Password" value={clientData.confirmPassword} onChange={(e) => setClientData({ ...clientData, confirmPassword: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" disabled={submitting} className="sm:col-span-2 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-blue-700 text-white font-semibold">
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Creating...' : 'Create Client Account & Open AI Advisor'}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <input type="text" required placeholder="User Name" value={expertData.name} onChange={(e) => setExpertData({ ...expertData, name: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="email" required placeholder="Email" value={expertData.email} onChange={(e) => setExpertData({ ...expertData, email: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="text" required placeholder="Skills (e.g. Python, React, AWS)" value={expertData.skills} onChange={(e) => setExpertData({ ...expertData, skills: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="number" required min={0} placeholder="Projects Done" value={expertData.completedProjects} onChange={(e) => setExpertData({ ...expertData, completedProjects: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <textarea rows={2} required placeholder="Experience" value={expertData.experience} onChange={(e) => setExpertData({ ...expertData, experience: e.target.value })} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md" />
          <input type="password" required minLength={6} placeholder="Password" value={expertData.password} onChange={(e) => setExpertData({ ...expertData, password: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input type="password" required minLength={6} placeholder="Confirm Password" value={expertData.confirmPassword} onChange={(e) => setExpertData({ ...expertData, confirmPassword: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" disabled={submitting} className="sm:col-span-2 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-teal-700 text-white font-semibold">
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Creating...' : 'Create Expert Profile & Open AI Advisor'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

function InlinePostProjectWidget({ user, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    subCategory: 'Python',
    skills: 'Python, AWS',
    budgetMin: 80,
    budgetMax: 160,
    projectType: 'Hourly'
  });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (user?.role === 'client' || user?.role === 'admin') {
        const res = await apiFetch('/api/client/projects', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
            budgetMin: Number(form.budgetMin),
            budgetMax: Number(form.budgetMax),
            status: 'Published'
          })
        });
        onCreated({ projectId: res.project.id, title: res.project.title });
      } else {
        const res = await apiFetch('/api/leads', {
          method: 'POST',
          body: JSON.stringify({
            source: 'get_matched',
            title: form.title,
            description: form.description,
            subCategory: form.subCategory,
            skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
            budgetMin: Number(form.budgetMin),
            budgetMax: Number(form.budgetMax),
            contactName: user?.name || '',
            contactEmail: user?.email || '',
            companyName: user?.company || ''
          })
        });
        onCreated({ projectId: res.leadId, title: form.title, matchedConsultants: res.matchedConsultants });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-900">
      <input type="text" required placeholder="Project Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md" />
      <textarea rows={2} required placeholder="Describe your requirements, stack & goals..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-md" />
      <input type="text" placeholder="Skills (comma-separated)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
      <select value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md">
        <option value="Python">Python</option>
        <option value="Java">Java</option>
        <option value="WordPress">WordPress</option>
        <option value="JavaScript & TypeScript">JavaScript & TypeScript</option>
        <option value="Cloud & DevOps">Cloud & DevOps</option>
      </select>
      <input type="number" placeholder="Min $/hr" value={form.budgetMin} onChange={(e) => setForm({ ...form, budgetMin: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
      <input type="number" placeholder="Max $/hr" value={form.budgetMax} onChange={(e) => setForm({ ...form, budgetMax: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
      <button type="submit" disabled={submitting} className="sm:col-span-2 px-4 py-2 rounded-md bg-blue-700 text-white font-semibold">
        {submitting ? 'Publishing...' : 'Publish Project & Sync to Dashboard'}
      </button>
    </form>
  );
}

function InlineBookWidget({ consultants, user, onBooked }) {
  const [cid, setCid] = useState(String(consultants?.[0]?.id || ''));
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const selected = consultants.find((c) => String(c.id) === String(cid));

  const loadSlots = async (consultantId, targetDate) => {
    if (!consultantId || !targetDate) return;
    const res = await apiFetch(`/api/consultants/${consultantId}/slots?date=${targetDate}`);
    setSlots(res.slots || []);
    setSlot(res.slots?.[0]?.startTime || '');
  };

  useEffect(() => {
    if (cid) loadSlots(cid, date);
  }, [cid, date]);

  const completeBooking = async (paymentId = null) => {
    const res = await apiFetch('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        consultantId: Number(cid),
        bookingDate: date,
        startTime: slot,
        clientName: user?.name || '',
        clientEmail: user?.email || '',
        topic: 'AI Advisor Scheduled Consultation',
        paymentId
      })
    });
    onBooked(res.booking, selected);
  };

  return (
    <div className="mt-3 bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-900">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <select value={cid} onChange={(e) => setCid(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-md">
          {consultants.map((c) => (
            <option key={c.id} value={c.id}>{c.name} (${c.consultationFee} · {c.timezone})</option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-md" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {slots.length === 0 ? (
          <span className="text-amber-700">No open slots on {date}. Choose another weekday.</span>
        ) : (
          slots.map((s) => (
            <button
              key={s.startTime}
              type="button"
              onClick={() => setSlot(s.startTime)}
              className={`px-2.5 py-1 rounded border font-semibold ${slot === s.startTime ? 'bg-blue-700 text-white border-blue-700' : 'bg-slate-50 border-slate-300'}`}
            >
              {s.startTime}
            </button>
          ))
        )}
      </div>

      <button
        type="button"
        disabled={!slot}
        onClick={() => (selected?.consultationFee > 0 ? setCheckoutOpen(true) : completeBooking(null))}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 text-white font-semibold disabled:opacity-50"
      >
        <Calendar className="w-3.5 h-3.5" />
        <span>{selected?.consultationFee > 0 ? `Pay $${selected.consultationFee} & Book Slot` : 'Confirm Free Booking'}</span>
      </button>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`Consultation with ${selected?.name || ''}`}
        description={`Confirm ${date} at ${slot}`}
        purpose="consultation_booking"
        amountUsd={selected?.consultationFee || 0}
        referenceId={String(cid)}
        onSuccess={(p) => completeBooking(p.id)}
      />
    </div>
  );
}

function InlineExpertProposalModal({ project, onSubmitted, onCancel }) {
  const [pitch, setPitch] = useState('');
  const [proposedBudget, setProposedBudget] = useState(125);
  const [estimatedTimeline, setEstimatedTimeline] = useState('4 weeks');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/expert/proposals', {
        method: 'POST',
        body: JSON.stringify({ leadId: project.id, pitch, proposedBudget: Number(proposedBudget), estimatedTimeline })
      });
      onSubmitted(project);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 p-3.5 rounded-lg bg-white border border-teal-700 space-y-2.5 text-xs">
      <p className="font-bold text-slate-900">Submit Proposal — {project.title}</p>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" required value={proposedBudget} onChange={(e) => setProposedBudget(e.target.value)} placeholder="Rate $/hr" className="px-2.5 py-1.5 border rounded" />
        <input type="text" required value={estimatedTimeline} onChange={(e) => setEstimatedTimeline(e.target.value)} placeholder="Timeline" className="px-2.5 py-1.5 border rounded" />
      </div>
      <textarea rows={2} required value={pitch} onChange={(e) => setPitch(e.target.value)} placeholder="Your technical approach & pitch..." className="w-full px-2.5 py-1.5 border rounded" />
      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className="px-3 py-1.5 rounded bg-teal-700 text-white font-semibold">
          {submitting ? 'Sending...' : 'Submit & Sync to Dashboard'}
        </button>
        <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded border font-semibold">Cancel</button>
      </div>
    </form>
  );
}

function InlineSupportWidget({ user, onSent }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: user?.name || '',
          email: user?.email || '',
          role: user?.role || 'client',
          inquiryType: 'AI Advisor Escalation',
          sourceChannel: 'ai_advisor_chat',
          message
        })
      });
      onSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-900">
      <textarea rows={2} required placeholder="Describe your support request for StackBridge admins..." value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
      <button type="submit" disabled={sending} className="px-4 py-2 rounded-md bg-slate-900 text-white font-semibold">
        {sending ? 'Sending...' : 'Send to Admin Support'}
      </button>
    </form>
  );
}

function getInitialMessageForUser(user) {
  if (!user) return null;
  if (user.role === 'consultant') {
    return {
      id: `welcome_${user.id}`,
      sender: 'bot',
      text: `Welcome back, ${user.name}! You are signed in as a Technical Expert. Everything you do here (submitting proposals, managing leads, updating profile) automatically reflects in your Technical Expert Dashboard.`,
      quickPrompts: [
        'Show onboarded projects',
        'Open my dashboard',
        'Explain membership tiers and lead fees',
        'Contact admin support'
      ]
    };
  }
  if (user.role === 'admin') {
    return {
      id: `welcome_${user.id}`,
      sender: 'bot',
      text: `Welcome back, ${user.name}! You are signed in as Administrator. Ask me to inspect live projects, consultants, or jump straight to the Admin Panel.`,
      quickPrompts: ['Open Admin Panel', 'Show onboarded projects', 'Find a Python CTO under $170/hr']
    };
  }
  return {
    id: `welcome_${user.id}`,
    sender: 'bot',
    text: `Welcome, ${user.name}! You are signed in as a Company Owner (${user.company || 'Client Workspace'}). Projects you post, leads you match, and consultations you book here automatically reflect in your Company Owner Dashboard.`,
    quickPrompts: [
      'Post a project',
      'Find a Python & AWS Fractional CTO under $170/hr',
      'Book a consultation',
      'Open my dashboard'
    ]
  };
}

export function AiAdvisorPage() {
  useSeo({
    title: 'AI Advisor — StackBridge',
    description: '24/7 StackBridge AI Advisor synced live with your Company Owner, Technical Expert, or Admin Dashboard.'
  });

  const { user, loading, logout } = useAuth();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [proposalProject, setProposalProject] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (user) {
      const initMsg = getInitialMessageForUser(user);
      setMessages(initMsg ? [initMsg] : []);
    } else {
      setMessages([]);
    }
  }, [user?.id]);

  const appendBot = (msg) => {
    setMessages((prev) => [...prev, { id: `b_${Date.now()}_${Math.random()}`, sender: 'bot', ...msg }]);
  };

  const sendMessage = async (textOverride) => {
    if (!user) return;
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;
    setMessages((prev) => [...prev, { id: `u_${Date.now()}`, sender: 'user', text: query }]);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await apiFetch('/api/chatbot/message', {
        method: 'POST',
        body: JSON.stringify({ message: query })
      });
      if ((res.recommendedConsultants || []).length > 0) {
        setSelectedIds([res.recommendedConsultants[0].id]);
      }
      appendBot({
        text: res.reply,
        actionType: res.actionType || null,
        defaultTrack: res.defaultTrack || 'client',
        consultants: res.recommendedConsultants || [],
        projects: res.projects || [],
        canSubmitProposal: Boolean(res.canSubmitProposal),
        navigationTargets: res.navigationTargets || [],
        quickPrompts: res.quickPrompts || [],
        criteria: res.extractedCriteria || {}
      });
    } catch (err) {
      appendBot({ text: `Error: ${err.message}` });
    } finally {
      setSending(false);
    }
  };

  const createMatchedLead = async (criteria) => {
    if (selectedIds.length === 0 || !user) return;
    const res = await apiFetch('/api/chatbot/create-lead', {
      method: 'POST',
      body: JSON.stringify({
        consultantIds: selectedIds,
        title: `AI Advisor Lead — ${user.company || user.name}`,
        description: `Matched via AI Advisor (${(criteria?.matchedSkills || []).join(', ') || 'Technical Advisory'})`,
        skills: criteria?.matchedSkills || [],
        budgetMax: criteria?.maxBudget || 160,
        contactName: user.name,
        contactEmail: user.email,
        companyName: user.company || ''
      })
    });
    appendBot({
      text: `Done! Lead #${res.leadId} was created for ${res.matchedConsultants.map((c) => c.name).join(', ')} and is now reflected in your dashboard.`,
      navigationTargets: [{ label: 'View in Dashboard', to: '/dashboard' }]
    });
  };

  if (loading) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Loading AI Advisor...
        </div>
      </section>
    );
  }

  // Login-first gate: Any user must sign in first before using AI Advisor
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-3 sm:px-6 py-10 sm:py-14 space-y-5">
        <div className="bg-slate-900 text-white rounded-xl p-6 flex items-start gap-4">
          <div className="w-11 h-11 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Sign In Required for StackBridge AI Advisor</h1>
            <p className="text-sm text-slate-300 mt-1">
              Sign in or create your Client / Technical Expert account first. Everything you post, match, book, or submit in AI Advisor automatically reflects in your respective dashboard.
            </p>
          </div>
        </div>

        <AuthGateCard />
      </section>
    );
  }

  const dashboardPath = user.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <section className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-10">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">StackBridge AI Advisor</h1>
              <p className="text-xs text-slate-300">
                Connected to {user.role === 'admin' ? 'Admin Panel' : user.role === 'consultant' ? 'Technical Expert Dashboard' : 'Company Owner Dashboard'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-emerald-300 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{user.name} ({user.role})</span>
            </span>
            <Link
              to={dashboardPath}
              className="px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold"
            >
              Open Dashboard
            </Link>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="p-5 space-y-4 max-h-[62vh] overflow-y-auto bg-slate-50">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-4 rounded-xl text-sm ${
                m.sender === 'user'
                  ? 'bg-blue-700 text-white ml-10'
                  : 'bg-white border border-slate-200 text-slate-900 mr-6'
              }`}
            >
              <p className="leading-relaxed">{m.text}</p>

              {(m.actionType === 'auth_signin' || m.actionType === 'auth_register') && (
                <div className="mt-3">
                  <AuthGateCard
                    defaultMode={m.actionType === 'auth_register' ? 'register' : 'login'}
                    defaultTrack={m.defaultTrack}
                    onComplete={(u, verb) =>
                      appendBot({
                        text: `Account ${verb}: ${u.name} (${u.email}, role: ${u.role}).`,
                        navigationTargets: [
                          { label: 'Open My Dashboard', to: u.role === 'admin' ? '/admin' : '/dashboard' }
                        ]
                      })
                    }
                  />
                </div>
              )}

              {m.actionType === 'post_project' && (
                <InlinePostProjectWidget
                  user={user}
                  onCreated={(res) =>
                    appendBot({
                      text: `Project "${res.title}" (#${res.projectId}) saved and reflected in your dashboard and On Boarded Projects!`,
                      navigationTargets: [
                        { label: 'View in My Dashboard', to: dashboardPath },
                        { label: 'View On Boarded Projects', to: '/#on-boarded-projects' }
                      ]
                    })
                  }
                />
              )}

              {m.actionType === 'book_consultation' && m.consultants?.length > 0 && (
                <InlineBookWidget
                  consultants={m.consultants}
                  user={user}
                  onBooked={(booking, c) =>
                    appendBot({
                      text: `Booking confirmed with ${c?.name} on ${booking.booking_date} at ${booking.start_time} and reflected in your dashboard's Bookings tab! Meeting link: ${booking.meeting_link}`,
                      navigationTargets: [{ label: 'View in My Dashboard', to: dashboardPath }]
                    })
                  }
                />
              )}

              {m.actionType === 'contact_support' && (
                <InlineSupportWidget
                  user={user}
                  onSent={() =>
                    appendBot({
                      text: 'Your support inquiry has been saved to Admin Panel → Contact & Support.'
                    })
                  }
                />
              )}

              {m.projects && m.projects.length > 0 && (
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {m.projects.map((p) => (
                      <div key={p.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between">
                        <div>
                          <p className="font-bold text-slate-900">{p.title}</p>
                          <p className="text-slate-600 mt-0.5 line-clamp-2">{p.description}</p>
                          <p className="text-slate-500 mt-1">${p.budget_min}–${p.budget_max}/hr · {p.status}</p>
                        </div>
                        {m.canSubmitProposal && (
                          <button
                            type="button"
                            onClick={() => setProposalProject(p)}
                            className="mt-2 px-3 py-1 rounded bg-teal-700 text-white font-semibold self-start"
                          >
                            Submit Proposal
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {proposalProject && (
                    <InlineExpertProposalModal
                      project={proposalProject}
                      onCancel={() => setProposalProject(null)}
                      onSubmitted={(proj) => {
                        setProposalProject(null);
                        appendBot({
                          text: `Proposal submitted for "${proj.title}" and synced to both your Expert Dashboard ("My Proposals") and the Company Owner's dashboard!`,
                          navigationTargets: [{ label: 'View in Expert Dashboard', to: '/dashboard' }]
                        });
                      }}
                    />
                  )}
                </div>
              )}

              {m.actionType !== 'book_consultation' && m.consultants && m.consultants.length > 0 && (
                <div className="mt-3 space-y-2.5 text-xs">
                  {m.consultants.map((c) => {
                    const checked = selectedIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`block p-3 rounded-lg border cursor-pointer ${
                          checked ? 'border-blue-700 bg-blue-50/40' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                              )
                            }
                            className="mt-0.5"
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                              <TierBadge tier={c.tier} />
                            </div>
                            <p className="text-slate-600 mt-0.5">{c.headline}</p>
                            {c.whyRecommended && (
                              <p className="text-blue-800 font-medium mt-0.5">{c.whyRecommended}</p>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })}

                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => createMatchedLead(m.criteria)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 text-white font-semibold disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Send Lead to Selected ({selectedIds.length}) & Sync to Dashboard</span>
                  </button>
                </div>
              )}

              {m.navigationTargets && m.navigationTargets.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.navigationTargets.map((nav, i) =>
                    nav.action === 'logout' ? (
                      <button
                        key={i}
                        type="button"
                        onClick={() => logout()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        {nav.label}
                      </button>
                    ) : (
                      <Link
                        key={i}
                        to={nav.to}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                      >
                        <span>{nav.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )
                  )}
                </div>
              )}

              {m.quickPrompts && m.quickPrompts.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.quickPrompts.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => sendMessage(qp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 border border-slate-200 text-xs font-medium text-slate-800"
                    >
                      <Sparkles className="w-3 h-3 text-blue-700" />
                      <span>{qp}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask AI Advisor: "Post a project", "Find a Python CTO", "Book a consultation"...'
            className="flex-1 px-4 py-2.5 border border-slate-300 rounded-md text-sm"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Thinking...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </section>
  );
}

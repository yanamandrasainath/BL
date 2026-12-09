import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, CreditCard, Download, HelpCircle, Shield, Sparkles, Star } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { CheckoutModal } from '../CheckoutModal';
import NotificationPreferencesCard from '../shared/NotificationPreferencesCard';

export function ExpertEarningsSection() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/expert/earnings').then(setData);
  }, []);

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading earnings & transactions...
      </div>
    );
  }

  const downloadReceipt = (p) => {
    const text = [
      'STACKBRIDGE — EXPERT TRANSACTION RECEIPT',
      `ID: TXN-${p.id}`,
      `Expert: ${user?.name} (${user?.email})`,
      `Gateway: ${p.gateway.toUpperCase()} (${p.country})`,
      `Reference: ${p.gateway_payment_id}`,
      `Purpose: ${p.purpose}`,
      `Amount: ${p.currency} ${p.amount}`,
      `Date: ${new Date(p.created_at).toLocaleString()}`
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stackbridge-receipt-${p.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-teal-700" />
          <span>Earnings & Payments</span>
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Consultation revenue, pending payouts, lead purchases, membership transactions, and invoices (Razorpay INR for India, Stripe USD outside India).
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Total Consultation Earnings</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">${data.totalEarnings}</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Pending (Confirmed Sessions)</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">${data.pendingPayments}</p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Platform Transactions</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data.payments.length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-bold text-slate-900">Membership, Lead & Featured Transactions</h3>
        {data.payments.length === 0 ? (
          <p className="text-xs text-slate-500">No payments recorded yet.</p>
        ) : (
          data.payments.map((p) => (
            <div key={p.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-900">{p.purpose} · {p.currency} {p.amount}</p>
                <p className="text-slate-500">{p.gateway.toUpperCase()} ({p.gateway_payment_id}) · {new Date(p.created_at).toLocaleDateString()}</p>
              </div>
              <button
                type="button"
                onClick={() => downloadReceipt(p)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded border border-slate-300 font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Invoice</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ExpertReviewsSection() {
  const [data, setData] = useState(null);
  const [replyDraft, setReplyDraft] = useState({});
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/expert/reviews');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  const submitReply = async (reviewId) => {
    const text = (replyDraft[reviewId] || '').trim();
    if (!text) return;
    await apiFetch(`/api/expert/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply: text })
    });
    setNotice('Reply submitted for admin moderation.');
    await load();
  };

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading client reviews...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reviews & Ratings</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Average Rating: <strong>{data.avgRating || '0.0'} ★</strong> across <strong>{data.reviewCount}</strong> verified client reviews.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {data.items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          No client reviews yet.
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{r.client_name} ({r.company_name})</p>
                  <p className="text-xs text-slate-500">
                    Communication: {r.communication_rating}/5 · Technical: {r.technical_rating}/5 · Delivery: {r.delivery_rating}/5
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {r.rating}/5
                </span>
              </div>
              <p className="text-slate-700">{r.comment}</p>

              {r.consultant_reply ? (
                <div className="p-3 rounded bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-semibold text-slate-800">
                    Your Reply ({r.reply_status === 'pending_moderation' ? 'Pending Admin Moderation' : r.reply_status}):
                  </p>
                  <p className="text-slate-600 mt-0.5">{r.consultant_reply}</p>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDraft[r.id] || ''}
                    onChange={(e) => setReplyDraft({ ...replyDraft, [r.id]: e.target.value })}
                    placeholder="Write a response (subject to admin moderation)..."
                    className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => submitReply(r.id)}
                    className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold"
                  >
                    Submit Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FeaturedListingSection({ onRefreshOverview }) {
  const [data, setData] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await apiFetch('/api/expert/featured');
    setData(res);
  };

  useEffect(() => {
    load();
  }, []);

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
        Loading Featured Listing status...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-700" />
              <span>Featured Listing (Homepage Showcase)</span>
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              The 30 newest members appear automatically on the Homepage Showcase for 1 month. Afterward, stay featured for $50/month.
            </p>
          </div>
          {!data.homepageFeatured && (
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
            >
              Promote on Homepage ($50/mo)
            </button>
          )}
        </div>

        {notice && (
          <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Current Featured Status</p>
            <p className="font-bold text-slate-900 mt-1">
              {data.homepageFeatured
                ? 'Active Paid Featured ($50/mo)'
                : data.within30DayShowcase
                ? 'Active 30-Day New Member Showcase'
                : 'Not Currently Featured'}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">30-Day Free Showcase Expiry</p>
            <p className="font-bold text-slate-900 mt-1">
              {new Date(data.initialShowcaseExpiresAt).toLocaleDateString()}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Paid Renewal Date</p>
            <p className="font-bold text-slate-900 mt-1">
              {data.renewalDate ? new Date(data.renewalDate).toLocaleDateString() : '—'}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900 mb-3">Purchase & Renewal History</h3>
        {data.history.length === 0 ? (
          <p className="text-xs text-slate-500">No featured listing purchases yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {data.history.map((h) => (
              <div key={h.id} className="p-3 rounded border border-slate-200 flex justify-between">
                <span>{h.purpose} ({h.gateway.toUpperCase()} · {h.gateway_payment_id})</span>
                <strong>{h.currency} {h.amount}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Homepage Featured Listing (+$50/mo)"
        description="Feature your profile in the Homepage Showcase for 30 days."
        purpose="homepage_featured"
        amountUsd={50}
        onSuccess={async () => {
          setNotice('Homepage Featured Listing activated!');
          await load();
          if (onRefreshOverview) onRefreshOverview();
        }}
      />
    </div>
  );
}

export function ExpertNotificationsSection({ onRefreshOverview }) {
  const [items, setItems] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/notifications');
    setItems(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-teal-700" />
          <span>Notifications</span>
        </h2>
        <button type="button" onClick={markAllRead} className="text-xs font-semibold text-teal-700 hover:underline">
          Mark all read
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No notifications yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div key={n.id} className={`p-3.5 rounded-lg border text-sm ${n.is_read ? 'bg-white border-slate-200' : 'bg-teal-50/50 border-teal-200'}`}>
              <p className="font-semibold text-slate-900">{n.title}</p>
              <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
              <p className="text-[11px] text-slate-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExpertHelpSupportSection() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [inquiryType, setInquiryType] = useState('Profile & Verification');
  const [sent, setSent] = useState(false);

  const [aiQuery, setAiQuery] = useState('');
  const [aiReply, setAiReply] = useState('');

  const sendAdmin = async (e) => {
    e.preventDefault();
    await apiFetch('/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        name: user?.name || 'Technical Expert',
        email: user?.email || '',
        role: 'consultant',
        inquiryType,
        sourceChannel: 'expert_dashboard_support',
        message
      })
    });
    setSent(true);
    setMessage('');
  };

  const askAi = async (e) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    const res = await apiFetch('/api/chatbot/message', {
      method: 'POST',
      body: JSON.stringify({ message: aiQuery })
    });
    setAiReply(res.reply);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-teal-700" />
          <span>Help & Support</span>
        </h2>

        <form onSubmit={askAi} className="space-y-2 text-sm bg-slate-50 p-4 rounded-lg border border-slate-200">
          <p className="text-xs font-bold text-slate-800">24/7 AI Platform Support Chatbot</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Ask about tiers, lead fees, Stripe/Razorpay, or renewal rules..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-md"
            />
            <button type="submit" className="px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold">
              Ask AI
            </button>
          </div>
          {aiReply && <p className="text-xs text-slate-700 pt-1">{aiReply}</p>}
        </form>

        <form onSubmit={sendAdmin} className="space-y-3 text-sm pt-2">
          <h3 className="text-base font-bold text-slate-900">Contact Site Administrators</h3>
          {sent && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              Message sent to StackBridge administrators.
            </div>
          )}
          <select
            value={inquiryType}
            onChange={(e) => setInquiryType(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          >
            <option value="Profile & Verification">Profile & Verification</option>
            <option value="Membership & Billing">Membership & Billing</option>
            <option value="Lead Dispute / Support">Lead Dispute / Support</option>
          </select>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how admins can help..."
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
          <button type="submit" className="px-5 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold">
            Send to Admin
          </button>
        </form>
      </div>
    </div>
  );
}

export function ExpertSettingsSection() {
  const { logout, refreshMe } = useAuth();
  const [emailPrefs, setEmailPrefs] = useState({ marketing: true, leadAlerts: true, bookingReminders: true });
  const [visibility, setVisibility] = useState('public');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/expert/profile').then((res) => {
      if (res.profile?.emailPreferences) setEmailPrefs(res.profile.emailPreferences);
      if (res.profile?.profileVisibility) setVisibility(res.profile.profileVisibility);
    });
  }, []);

  const savePrefs = async (e) => {
    e.preventDefault();
    setNotice('');
    await apiFetch('/api/expert/settings', {
      method: 'PUT',
      body: JSON.stringify({ emailPreferences: emailPrefs, profileVisibility: visibility })
    });
    await refreshMe();
    setNotice('Email & visibility settings updated.');
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify(passwords)
      });
      setPasswords({ currentPassword: '', newPassword: '' });
      setNotice('Password changed successfully.');
    } catch (err) {
      setError(err.message || 'Unable to change password.');
    }
  };

  const handleDeactivate = async () => {
    await apiFetch('/api/expert/settings', {
      method: 'PUT',
      body: JSON.stringify({ deactivateAccount: true })
    });
    logout();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-teal-700" />
          <span>Settings & Account Security</span>
        </h2>
      </div>

      {notice && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={savePrefs} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
        <h3 className="text-base font-bold text-slate-900">Email Preferences & Profile Visibility</h3>
        <div className="space-y-2 text-xs">
          {[
            ['leadAlerts', 'Receive email alerts for new matched leads'],
            ['bookingReminders', 'Receive consultation booking & reschedule reminders'],
            ['marketing', 'Receive platform updates & case study highlights']
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(emailPrefs[key])}
                onChange={(e) => setEmailPrefs({ ...emailPrefs, [key]: e.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Public Directory Visibility</label>
          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            className="w-full sm:w-64 px-3 py-2 border border-slate-300 rounded-md text-xs"
          >
            <option value="public">Public (Visible in Directory)</option>
            <option value="private">Private (Hidden)</option>
          </select>
        </div>

        <button type="submit" className="px-4 py-2 rounded-md bg-teal-700 text-white text-xs font-semibold">
          Save Preferences
        </button>
      </form>

      <form onSubmit={changePassword} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3 text-sm">
        <h3 className="text-base font-bold text-slate-900">Change Password</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min 6 chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold">
          Update Password
        </button>
      </form>

      <NotificationPreferencesCard accent="teal" />

      <div className="bg-white border border-red-200 rounded-xl p-5 sm:p-6 space-y-2 text-sm">
        <h3 className="text-base font-bold text-red-700">Account Deactivation</h3>
        <p className="text-xs text-slate-600">
          Deactivating your profile hides you from the directory and signs you out. (Note: unpaid subscriptions downgrade to Free without deactivation.)
        </p>
        <button
          type="button"
          onClick={handleDeactivate}
          className="px-4 py-2 rounded-md border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold"
        >
          Deactivate Expert Account
        </button>
      </div>
    </div>
  );
}

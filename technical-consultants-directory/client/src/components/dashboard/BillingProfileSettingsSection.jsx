import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, CreditCard, Download, HelpCircle, Shield } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { CheckoutModal } from '../CheckoutModal';
import NotificationPreferencesCard from '../shared/NotificationPreferencesCard';

export function PaymentsSection({ onRefreshOverview }) {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [tab, setTab] = useState('all');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPurpose, setCheckoutPurpose] = useState('featured_project_post');
  const [checkoutAmount, setCheckoutAmount] = useState(49);
  const [refundReason, setRefundReason] = useState('');
  const [refundPaymentId, setRefundPaymentId] = useState('');
  const [notice, setNotice] = useState('');

  const loadPayments = async () => {
    const res = await apiFetch('/api/client/payments');
    setPayments(res.items || []);
    setRefunds(res.refundRequests || []);
    if (res.items?.length && !refundPaymentId) {
      setRefundPaymentId(String(res.items[0].id));
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const filtered = payments.filter((p) => {
    if (tab === 'all') return true;
    if (tab === 'consultation') return p.purpose.includes('booking') || p.purpose.includes('consult');
    if (tab === 'project') return p.purpose.includes('project');
    if (tab === 'lead') return p.purpose.includes('lead');
    return true;
  });

  const downloadInvoice = (p) => {
    const content = [
      'STACKBRIDGE — PAYMENT RECEIPT / INVOICE',
      `Invoice #: INV-${p.id}`,
      `Date: ${new Date(p.created_at).toLocaleString()}`,
      `Client: ${user?.name} (${user?.email})`,
      `Company: ${user?.company || 'N/A'}`,
      `Gateway: ${p.gateway.toUpperCase()} (${p.country})`,
      `Transaction ID: ${p.gateway_payment_id}`,
      `Purpose: ${p.purpose}`,
      `Amount Paid: ${p.currency} ${p.amount}`,
      `Status: ${p.status}`
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stackbridge-invoice-${p.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundPaymentId || !refundReason.trim()) return;
    await apiFetch('/api/client/refunds', {
      method: 'POST',
      body: JSON.stringify({ paymentId: Number(refundPaymentId), reason: refundReason })
    });
    setRefundReason('');
    setNotice('Refund request submitted for admin review.');
    await loadPayments();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-700" />
            <span>Payments & Billing</span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Automatic gateway routing: Razorpay (INR) for India, Stripe (USD) for international accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCheckoutPurpose('featured_project_post');
            setCheckoutAmount(49);
            setCheckoutOpen(true);
          }}
          className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
        >
          Pay Featured Project Post ($49)
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            ['all', 'All Transactions'],
            ['consultation', 'Consultation Payments'],
            ['project', 'Project Post Payments'],
            ['lead', 'Lead Charges']
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${
                tab === key
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No transactions recorded in this category.</p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((p) => (
              <div key={p.id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {p.purpose} · {p.currency} {p.amount}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    {p.gateway.toUpperCase()} ({p.gateway_payment_id}) · {new Date(p.created_at).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadInvoice(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-slate-800 font-semibold hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {payments.length > 0 && (
        <form onSubmit={handleRefundSubmit} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3 text-sm">
          <h3 className="text-base font-bold text-slate-900">Request Refund / Payment Support</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={refundPaymentId}
              onChange={(e) => setRefundPaymentId(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md"
            >
              {payments.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.purpose} ({p.currency} {p.amount})
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Reason for refund request..."
              className="px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-slate-900 text-white text-xs font-semibold"
          >
            Submit Refund Request
          </button>

          {refunds.length > 0 && (
            <div className="pt-3 border-t border-slate-200 text-xs space-y-1">
              {refunds.map((rf) => (
                <p key={rf.id} className="text-slate-600">
                  Refund #{rf.id} (Payment #{rf.payment_id}): <strong>{rf.status}</strong> — {rf.reason}
                </p>
              ))}
            </div>
          )}
        </form>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Featured Project Post Checkout"
        description="Auto-routes to Razorpay (INR) for India or Stripe (USD) outside India."
        purpose={checkoutPurpose}
        amountUsd={checkoutAmount}
        onSuccess={() => {
          loadPayments();
          if (onRefreshOverview) onRefreshOverview();
        }}
      />
    </div>
  );
}

export function NotificationsSection({ onRefreshOverview }) {
  const [items, setItems] = useState([]);

  const load = async () => {
    const res = await apiFetch('/api/notifications');
    setItems(res.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    await load();
    if (onRefreshOverview) onRefreshOverview();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-blue-700" />
          <span>Notifications</span>
        </h2>
        <button
          type="button"
          onClick={markAllRead}
          className="text-xs font-semibold text-blue-700 hover:underline"
        >
          Mark all read
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No notifications yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-lg border text-sm flex items-start justify-between gap-3 ${
                n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-200'
              }`}
            >
              <div>
                <p className="font-semibold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="text-xs font-semibold text-blue-700 shrink-0 hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CompanyProfileSection() {
  const { refreshMe } = useAuth();
  const [form, setForm] = useState({
    company: '',
    companyLogo: '',
    website: '',
    industry: '',
    companySize: '',
    location: '',
    name: '',
    email: '',
    phone: '',
    companyDescription: '',
    preferredTechnologies: '',
    businessRequirements: '',
    country: 'US',
    timezone: 'America/New_York'
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch('/api/client/company-profile').then((res) => {
      if (res.profile) setForm((prev) => ({ ...prev, ...res.profile }));
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await apiFetch('/api/client/company-profile', {
        method: 'PUT',
        body: JSON.stringify(form)
      });
      await refreshMe();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Company Profile</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Maintain your company profile, contact details, preferred stack, and business requirements.
        </p>
      </div>

      {saved && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4" />
          <span>Company profile saved to database.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          ['company', 'Company Name'],
          ['companyLogo', 'Company Logo URL'],
          ['website', 'Website'],
          ['industry', 'Industry'],
          ['companySize', 'Company Size (e.g. 11–50)'],
          ['location', 'Location (City, Country)'],
          ['name', 'Contact Person'],
          ['email', 'Business Email', true],
          ['phone', 'Phone Number'],
          ['preferredTechnologies', 'Preferred Technologies (e.g. Python, React, AWS)']
        ].map(([key, label, readOnly]) => (
          <div key={key}>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
            <input
              type="text"
              readOnly={Boolean(readOnly)}
              value={form[key] || ''}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className={`w-full px-3 py-2 border border-slate-300 rounded-md ${readOnly ? 'bg-slate-50 text-slate-500' : ''}`}
            />
          </div>
        ))}

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Company Description</label>
          <textarea
            rows={3}
            value={form.companyDescription || ''}
            onChange={(e) => setForm({ ...form, companyDescription: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Business Requirements</label>
          <textarea
            rows={3}
            value={form.businessRequirements || ''}
            onChange={(e) => setForm({ ...form, businessRequirements: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-md"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold"
      >
        {saving ? 'Saving...' : 'Save Company Profile'}
      </button>
    </form>
  );
}

export function HelpSupportSection({ onNavigateSection }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    inquiryType: 'Platform & Consultant Matching',
    budgetRange: '$5,000 - $15,000',
    urgency: 'normal',
    referenceUrl: '',
    message: ''
  });
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await apiFetch('/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        name: user?.name || 'Business Owner',
        email: user?.email || '',
        company: user?.company || '',
        role: 'client',
        preferredTimezone: user?.timezone || 'America/New_York',
        sourceChannel: 'company_dashboard_support',
        ...form
      })
    });
    setSent(true);
    setForm((prev) => ({ ...prev, message: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-700" />
            <span>Help & Support</span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Contact site administrators directly or launch the 24/7 AI Consultant Assistant.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateSection('ai_assistant')}
          className="px-4 py-2 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold"
        >
          Open AI Support Assistant
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
        {sent && (
          <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            Support request received by StackBridge administrators.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Type</label>
            <select
              value={form.inquiryType}
              onChange={(e) => setForm({ ...form, inquiryType: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value="Platform & Consultant Matching">Platform & Consultant Matching</option>
              <option value="Billing / Invoice / Refund">Billing / Invoice / Refund</option>
              <option value="Dispute & Verification">Dispute & Verification</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Urgency</label>
            <select
              value={form.urgency}
              onChange={(e) => setForm({ ...form, urgency: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value="normal">Normal</option>
              <option value="high">High Priority</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Budget</label>
            <input
              type="text"
              value={form.budgetRange}
              onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reference URL</label>
            <input
              type="text"
              value={form.referenceUrl}
              onChange={(e) => setForm({ ...form, referenceUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
            <textarea
              rows={3}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold"
        >
          Send to Admin Support
        </button>
      </form>
    </div>
  );
}

export function SettingsSection() {
  const { user, refreshMe } = useAuth();
  const [country, setCountry] = useState(user?.country || 'US');
  const [timezone, setTimezone] = useState(user?.timezone || 'America/New_York');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const saveRegion = async (e) => {
    e.preventDefault();
    setNotice('');
    await apiFetch('/api/client/company-profile', {
      method: 'PUT',
      body: JSON.stringify({ country, timezone })
    });
    await refreshMe();
    setNotice('Billing country & timezone preferences updated.');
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
      setNotice('Password updated successfully.');
    } catch (err) {
      setError(err.message || 'Unable to change password.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-700" />
          <span>Account & Security Settings</span>
        </h2>
      </div>

      {notice && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={saveRegion} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
        <h3 className="text-base font-bold text-slate-900">Payment Gateway & Timezone</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Country / Payment Gateway</label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            >
              <option value="US">United States — Stripe (USD)</option>
              <option value="IN">India — Razorpay (INR)</option>
              <option value="GB">United Kingdom — Stripe (USD)</option>
              <option value="DE">Germany — Stripe (USD)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-semibold">
          Save Preferences
        </button>
      </form>

      <form onSubmit={changePassword} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 text-sm">
        <h3 className="text-base font-bold text-slate-900">Change Password</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

      <NotificationPreferencesCard accent="blue" />
    </div>
  );
}

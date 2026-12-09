import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/api';

const DEMO_ACCOUNTS = [
  { label: 'Admin (Ops & Billing)', email: 'admin@stackbridge.io', tag: 'Admin' },
  { label: 'Client — US (Stripe USD)', email: 'client.us@acmesaas.io', tag: 'Client US' },
  { label: 'Client — India (Razorpay INR)', email: 'client.in@finscale.in', tag: 'Client IN' },
  { label: 'Arjun Mehta (Tier 4 Partner)', email: 'arjun.mehta@stackbridge.io', tag: 'Tier 4' },
  { label: 'Marcus Vance (Tier 3 Expiring)', email: 'marcus.vance@stackbridge.io', tag: 'Tier 3' },
  { label: 'Vikram Joshi (Tier 1 Free)', email: 'vikram.joshi@stackbridge.io', tag: 'Tier 1 Free' }
];

export function LoginPage() {
  useSeo({
    title: 'Sign In or Join Directory',
    description: 'Sign in as a Client, Technical Consultant, or Administrator, or register a new profile.'
  });

  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('consultant');
  const [country, setCountry] = useState('US');
  const [timezone, setTimezone] = useState('America/New_York');
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, role, country, timezone, company });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail) => {
    setError('');
    setLoading(true);
    try {
      await login(demoEmail, 'DemoPassword123!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex border-b border-slate-200 pb-3 gap-4">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`inline-flex items-center gap-1.5 text-sm font-bold pb-2 border-b-2 ${
              mode === 'login'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`inline-flex items-center gap-1.5 text-sm font-bold pb-2 border-b-2 ${
              mode === 'register'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-500'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Account</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Type</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
                  >
                    <option value="consultant">Technical Consultant (30-Day Showcase)</option>
                    <option value="client">Client / SMB Hiring Team</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Country (Gateway Routing)</label>
                  <select
                    value={country}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCountry(val);
                      if (val === 'IN') setTimezone('Asia/Kolkata');
                    }}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
                  >
                    <option value="US">United States (Stripe)</option>
                    <option value="IN">India (Razorpay)</option>
                    <option value="GB">United Kingdom (Stripe)</option>
                    <option value="DE">Germany (Stripe)</option>
                    <option value="CA">Canada (Stripe)</option>
                  </select>
                </div>
              </div>

              {role === 'client' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium p-2.5 rounded">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-md"
          >
            {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>

      {/* 1-Click Demo Role Access for Evaluation */}
      <div className="lg:col-span-5 bg-slate-900 text-white border border-slate-800 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-400" />
          <h2 className="text-base font-bold">Quick Demo Account Access</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Test any workflow immediately (US Stripe vs India Razorpay checkout, Tier 1 chat restriction, Tier 4 free leads, or Admin billing automation). Password for all demo accounts: <code className="text-amber-300">DemoPassword123!</code>
        </p>
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => quickLogin(acc.email)}
              className="w-full flex items-center justify-between bg-slate-800 hover:bg-blue-700 border border-slate-700 rounded-md px-3.5 py-2.5 text-left transition-colors"
            >
              <div>
                <span className="block text-xs font-bold text-white">{acc.label}</span>
                <span className="block text-[11px] text-slate-400">{acc.email}</span>
              </div>
              <span className="text-[11px] font-semibold bg-slate-900 text-slate-200 px-2 py-0.5 rounded">
                {acc.tag}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

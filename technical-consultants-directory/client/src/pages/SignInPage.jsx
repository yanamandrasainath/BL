import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Code2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/api';

export function SignInPage() {
  useSeo({
    title: 'Sign In — StackBridge',
    description: 'Sign in or create an account to hire a fractional CTO or create your technical expert profile.'
  });

  const { register, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // null until the user clicks one of the two side-by-side options (or arrives via ?role=client|consultant)
  const initialRole = searchParams.get('role');
  const [selectedTrack, setSelectedTrack] = useState(
    initialRole === 'client' || initialRole === 'consultant' ? initialRole : null
  );
  const [authMode, setAuthMode] = useState('register'); // 'register' | 'login'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam === 'client' || roleParam === 'consultant') {
      setSelectedTrack(roleParam);
    } else {
      setSelectedTrack(null);
    }
    setError('');
  }, [location.key, searchParams]);

  // Client ("Want to hire fractional CTO") fields
  const [clientForm, setClientForm] = useState({
    name: '',
    email: '',
    company: '',
    projectDescription: '',
    password: '',
    confirmPassword: ''
  });

  // Expert ("Want to create technical expert profile") fields
  const [expertForm, setExpertForm] = useState({
    name: '',
    email: '',
    skills: '',
    completedProjects: '',
    experience: '',
    password: '',
    confirmPassword: ''
  });

  // Returning user login fields
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  });

  const handleSelectTrack = (track) => {
    setSelectedTrack(track);
    setError('');
  };

  const handleClientRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (clientForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (clientForm.password !== clientForm.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        role: 'client',
        name: clientForm.name,
        email: clientForm.email,
        company: clientForm.company,
        projectDescription: clientForm.projectDescription,
        password: clientForm.password,
        confirmPassword: clientForm.confirmPassword
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to create client account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpertRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (expertForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (expertForm.password !== expertForm.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        role: 'consultant',
        name: expertForm.name,
        email: expertForm.email,
        skills: expertForm.skills,
        completedProjects: Number(expertForm.completedProjects) || 0,
        experience: expertForm.experience,
        password: expertForm.password,
        confirmPassword: expertForm.confirmPassword
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to create technical expert profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(loginForm.email, loginForm.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-3 sm:px-6 py-12">
      <div className="text-left">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Sign In
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Choose how you want to continue on StackBridge.
        </p>
      </div>

      {/* Two Side-by-Side Options (hidden once one is selected; clicking Sign In again restores them) */}
      {!selectedTrack && (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleSelectTrack('client')}
            className="text-left p-6 rounded-xl border-2 transition-colors bg-white border-slate-200 hover:border-blue-400"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Want to hire fractional CTO
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Share your company and project details to get started.
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectTrack('consultant')}
            className="text-left p-6 rounded-xl border-2 transition-colors bg-white border-slate-200 hover:border-teal-400"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Want to create technical expert profile
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  List your skills, completed projects, and experience.
                </p>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Selected Option Form */}
      {selectedTrack && (
        <div className="mt-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  selectedTrack === 'client' ? 'text-blue-700' : 'text-teal-700'
                }`}
              >
                {selectedTrack === 'client'
                  ? 'Hire Fractional CTO'
                  : 'Technical Expert Profile'}
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                {authMode === 'register'
                  ? selectedTrack === 'client'
                    ? 'Create Client Account'
                    : 'Create Technical Expert Profile'
                  : 'Sign In to Your Account'}
              </h3>
            </div>

            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setError('');
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                New Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setError('');
                }}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing Sign In
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-5 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full sm:w-auto px-6 py-2.5 rounded-md text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                  selectedTrack === 'client'
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-teal-700 hover:bg-teal-800'
                }`}
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : selectedTrack === 'client' ? (
            <form onSubmit={handleClientRegister} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    User Name
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.name}
                    onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                    placeholder="e.g. Sarah Chen"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                    placeholder="sarah@company.com"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={clientForm.company}
                  onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })}
                  placeholder="e.g. Acme SaaS Inc."
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Project Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={clientForm.projectDescription}
                  onChange={(e) =>
                    setClientForm({ ...clientForm, projectDescription: e.target.value })
                  }
                  placeholder="Describe your product, technical stack, goals, or challenges..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={clientForm.password}
                    onChange={(e) => setClientForm({ ...clientForm, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={clientForm.confirmPassword}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, confirmPassword: e.target.value })
                    }
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-2.5 rounded-md text-sm font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Account...' : 'Sign In & Continue'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleExpertRegister} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    User Name
                  </label>
                  <input
                    type="text"
                    required
                    value={expertForm.name}
                    onChange={(e) => setExpertForm({ ...expertForm, name: e.target.value })}
                    placeholder="e.g. Arjun Mehta"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={expertForm.email}
                    onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
                    placeholder="arjun@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Skills
                  </label>
                  <input
                    type="text"
                    required
                    value={expertForm.skills}
                    onChange={(e) => setExpertForm({ ...expertForm, skills: e.target.value })}
                    placeholder="e.g. Python, FastAPI, React, AWS"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Projects Done
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={expertForm.completedProjects}
                    onChange={(e) =>
                      setExpertForm({ ...expertForm, completedProjects: e.target.value })
                    }
                    placeholder="e.g. 12"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Experience
                </label>
                <textarea
                  rows={3}
                  required
                  value={expertForm.experience}
                  onChange={(e) => setExpertForm({ ...expertForm, experience: e.target.value })}
                  placeholder="Describe your years of experience, leadership roles, and key architectures..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={expertForm.password}
                    onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={expertForm.confirmPassword}
                    onChange={(e) =>
                      setExpertForm({ ...expertForm, confirmPassword: e.target.value })
                    }
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-2.5 rounded-md text-sm font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Profile...' : 'Create Expert Profile & Continue'}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}

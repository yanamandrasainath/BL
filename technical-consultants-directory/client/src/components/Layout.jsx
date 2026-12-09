import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    company: '',
    role: 'client',
    inquiryType: 'Platform & Matching Support',
    budgetRange: '',
    preferredTimezone: 'America/New_York',
    urgency: 'normal',
    message: ''
  });
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSectionScroll = (e, sectionId) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.history.replaceState(null, '', `/#${sectionId}`);
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  const handleContactScroll = (e) => {
    e.preventDefault();
    const el = document.getElementById('contact-us');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isSectionActive = (sectionId) =>
    location.pathname === '/' && location.hash === `#${sectionId}`;

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSending(true);
    setContactError('');
    setContactSent(false);
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          ...contactForm,
          sourceChannel: 'footer_contact_us'
        })
      });
      setContactSent(true);
      setContactForm({
        name: '',
        email: '',
        company: '',
        role: 'client',
        inquiryType: 'Platform & Matching Support',
        budgetRange: '',
        preferredTimezone: 'America/New_York',
        urgency: 'normal',
        message: ''
      });
    } catch (err) {
      setContactError(err.message || 'Unable to send message.');
    } finally {
      setContactSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-16 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-4">
          <Link
            to="/"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            StackBridge
          </Link>

          <nav
            aria-label="Main Navigation"
            className="flex flex-wrap md:flex-nowrap items-center gap-1 lg:gap-1.5"
          >
            <a
              href="/#on-boarded-projects"
              onClick={(e) => handleSectionScroll(e, 'on-boarded-projects')}
              className={`px-2 lg:px-3 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-colors ${
                isSectionActive('on-boarded-projects')
                  ? 'bg-blue-50 text-blue-800 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              On Boarded Projects
            </a>

            <a
              href="/#technical-expertise"
              onClick={(e) => handleSectionScroll(e, 'technical-expertise')}
              className={`px-2 lg:px-3 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-colors ${
                isSectionActive('technical-expertise')
                  ? 'bg-blue-50 text-blue-800 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Technical Expertise
            </a>

            <NavLink
              to="/ai-advisor"
              className={({ isActive }) =>
                `px-2 lg:px-3 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              AI Advisor
            </NavLink>

            <a
              href="#contact-us"
              onClick={handleContactScroll}
              className="px-2 lg:px-3 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Contact Us
            </a>

            {user ? (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `px-2.5 lg:px-4 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-800 hover:bg-slate-900 text-white'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2.5 lg:px-3 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <NavLink
                to="/sign-in"
                className={({ isActive }) =>
                  `px-2.5 lg:px-4 py-1.5 lg:py-2 rounded-md text-xs lg:text-sm font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-blue-800 text-white'
                      : 'bg-blue-700 hover:bg-blue-800 text-white'
                  }`
                }
              >
                Sign In
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {!location.pathname.startsWith('/admin') && (
        <footer
          id="contact-us"
          className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16 scroll-mt-20"
        >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-bold text-white">StackBridge</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Fractional CTOs, technical consultants, and senior architects for companies scaling digital platforms, migrating stacks, and enforcing clear handoff documentation.
            </p>

            <div className="pt-2 space-y-2 text-xs">
              <p className="text-slate-400">
                Admin Support:{' '}
                <a href="mailto:support@stackbridge.io" className="text-blue-400 hover:underline font-medium">
                  support@stackbridge.io
                </a>
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <a
                  href="/#on-boarded-projects"
                  onClick={(e) => handleSectionScroll(e, 'on-boarded-projects')}
                  className="hover:text-white"
                >
                  On Boarded Projects
                </a>
                <a
                  href="/#technical-expertise"
                  onClick={(e) => handleSectionScroll(e, 'technical-expertise')}
                  className="hover:text-white"
                >
                  Technical Expertise
                </a>
                <Link to="/ai-advisor" className="hover:text-white">
                  AI Advisor
                </Link>
                <Link to="/sign-in" className="hover:text-white">
                  Sign In
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-800/70 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-2 text-white mb-1">
              <Mail className="w-4 h-4 text-blue-400" />
              <h3 className="text-base font-bold">Contact Us</h3>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Reach StackBridge site administrators directly for matching support, enterprise inquiries, or account help.
            </p>

            {contactSent && (
              <div className="mb-4 p-3 rounded-md bg-emerald-950 border border-emerald-700 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Message received! Site administrators have logged your Contact Us inquiry.</span>
              </div>
            )}

            {contactError && (
              <div className="mb-4 p-3 rounded-md bg-red-950 border border-red-700 text-red-200 text-xs">
                {contactError}
              </div>
            )}

            <form onSubmit={handleContactSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white placeholder-slate-400"
              />
              <input
                type="email"
                required
                placeholder="Work Email *"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white placeholder-slate-400"
              />
              <input
                type="text"
                placeholder="Company Name"
                value={contactForm.company}
                onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white placeholder-slate-400"
              />
              <select
                value={contactForm.role}
                onChange={(e) => setContactForm({ ...contactForm, role: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white"
              >
                <option value="client">Client / Business Owner</option>
                <option value="consultant">Technical Expert / Fractional CTO</option>
                <option value="partner">Sponsor / Partner</option>
              </select>
              <select
                value={contactForm.inquiryType}
                onChange={(e) => setContactForm({ ...contactForm, inquiryType: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white"
              >
                <option value="Platform & Matching Support">Platform & Matching Support</option>
                <option value="Membership & Billing Inquiry">Membership & Billing Inquiry</option>
                <option value="Banner Advertising Inquiry">Banner Advertising Inquiry</option>
                <option value="Technical Consultation Request">Technical Consultation Request</option>
              </select>
              <input
                type="text"
                placeholder="Estimated Budget / Timezone (Optional)"
                value={contactForm.budgetRange}
                onChange={(e) => setContactForm({ ...contactForm, budgetRange: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white placeholder-slate-400"
              />
              <textarea
                rows={3}
                required
                placeholder="How can our admin team help you? *"
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-md border border-slate-600 bg-slate-900 text-white placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={contactSending}
                className="sm:col-span-2 w-full sm:w-auto px-5 py-2.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold disabled:opacity-60"
              >
                {contactSending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-slate-800 py-4 px-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} StackBridge Technical Consultants Directory.
        </div>
        </footer>
      )}

      {/* Bottom-Right Floating AI Advisor Launcher (navigates to /ai-advisor chat) */}
      {!location.pathname.startsWith('/admin') && location.pathname !== '/ai-advisor' && (
        <Link
          to="/ai-advisor"
          aria-label="AI Advisor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-lg border border-blue-800 transition-colors"
        >
          <Bot className="w-4 h-4 shrink-0" />
          <span>AI Advisor</span>
        </Link>
      )}
    </div>
  );
}

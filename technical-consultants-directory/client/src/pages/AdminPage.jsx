import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  CreditCard,
  FileCheck2,
  FolderKanban,
  Globe,
  Headphones,
  LayoutDashboard,
  Layers,
  Lock,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AdminUsersSection, AdminVerificationSection } from '../components/admin/AdminUsersAndVerification';
import {
  AdminCategoriesSection,
  AdminFeaturedListingsSection,
  AdminMembershipSection,
  AdminProjectsSection
} from '../components/admin/AdminPlansCategoriesProjects';
import {
  AdminBookingsSection,
  AdminLeadsSection,
  AdminMessagingModerationSection,
  AdminProposalsSection
} from '../components/admin/AdminLeadsProposalsBookingsMsg';
import {
  AdminBannersSection,
  AdminCaseStudiesSection,
  AdminPaymentsSection,
  AdminReviewsSection
} from '../components/admin/AdminPaymentsReviewsContent';
import {
  AdminAiChatbotSection,
  AdminContactSupportSection,
  AdminEmailsSection,
  AdminReportsAnalyticsSection,
  AdminRolesAndAuditSection,
  AdminSiteSettingsSection
} from '../components/admin/AdminCommsAiSupportGovernance';

const ADMIN_SIDEBAR = [
  { id: 'overview', label: 'Dashboard Overview', Icon: LayoutDashboard },
  { id: 'users', label: 'User Management', Icon: Users },
  { id: 'company_owners', label: 'Company Owners', Icon: Building2 },
  { id: 'technical_experts', label: 'Technical Experts', Icon: UserCheck },
  { id: 'verification', label: 'Profile Verification', Icon: ShieldCheck },
  { id: 'memberships', label: 'Membership Management', Icon: Award },
  { id: 'categories', label: 'Consultant Categories', Icon: Layers },
  { id: 'projects', label: 'Project Management', Icon: FolderKanban },
  { id: 'leads', label: 'Lead Management', Icon: Target },
  { id: 'proposals', label: 'Proposal Management', Icon: FileCheck2 },
  { id: 'bookings', label: 'Booking Management', Icon: Calendar },
  { id: 'messaging', label: 'Messaging Management', Icon: MessageSquare },
  { id: 'payments', label: 'Payment Management', Icon: CreditCard },
  { id: 'featured', label: 'Featured Listings', Icon: Sparkles },
  { id: 'reviews', label: 'Reviews & Ratings', Icon: Star },
  { id: 'case_studies', label: 'Case Studies & Blog', Icon: BookOpen },
  { id: 'banners', label: 'Banner Advertisements', Icon: Megaphone },
  { id: 'emails', label: 'Email & Notifications', Icon: Mail },
  { id: 'ai_chatbot', label: 'AI Chatbot Management', Icon: Bot },
  { id: 'support', label: 'Contact & Support', Icon: Headphones },
  { id: 'reports', label: 'Reports & Analytics', Icon: BarChart3 },
  { id: 'website', label: 'Website Management', Icon: Briefcase },
  { id: 'seo', label: 'SEO Settings', Icon: Globe },
  { id: 'roles', label: 'Admin Roles & Permissions', Icon: Shield },
  { id: 'audit', label: 'Audit Logs', Icon: ClipboardList },
  { id: 'general', label: 'General Settings', Icon: Settings }
];

export function AdminPage() {
  useSeo({
    title: 'StackBridge – Admin Panel',
    description: 'StackBridge Administration & RBAC Marketplace Governance.'
  });

  const { user, login, logout, loading } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const loadOverview = async () => {
    try {
      const res = await apiFetch('/api/admin/dashboard-overview');
      setOverview(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadOverview();
    }
  }, [user?.id, user?.role]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const loggedIn = await login(email, password);
      if (loggedIn.role !== 'admin') {
        logout();
        setAuthError('Access denied: only Administrator accounts may enter /admin.');
      }
    } catch (err) {
      setAuthError(err.message || 'Invalid admin credentials.');
    } finally {
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <section className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border rounded-xl p-6 text-sm text-slate-600">Loading Admin Panel...</div>
      </section>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <section className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">StackBridge – Admin Panel</h1>
              <p className="text-xs text-slate-600">Role-Based Administration Sign In</p>
            </div>
          </div>

          {user && user.role !== 'admin' && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Signed in as <strong>{user.email}</strong> ({user.role}). Role-based access control restricts <code>/admin</code> to administrator accounts. Sign in below with an admin account to continue.
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@stackbridge.io"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-2.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-semibold"
            >
              {signingIn ? 'Verifying Admin Access...' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const uStats = overview?.userStats || {};
  const bStats = overview?.businessStats || {};
  const fStats = overview?.financialStats || {};

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      {/* Top Admin Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-slate-900 uppercase tracking-wider">
                StackBridge – Admin Panel
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">StackBridge Administration</span>
              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white">
                Admin access · {user.adminRole || 'super_admin'}
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Platform Overview
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor and manage the complete consulting marketplace across Company Owners and Technical Experts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Admin Menu</span>
          </button>
        </div>

        {/* 4 Summary Tiles */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
            <p className="text-2xl font-bold text-slate-900">{uStats.totalUsers || 0}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Total users</p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
            <p className="text-2xl font-bold text-slate-900">{uStats.totalExperts || 0}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Technical experts</p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
            <p className="text-2xl font-bold text-slate-900">{uStats.totalClients || 0}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Company owners</p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50">
            <p className="text-2xl font-bold text-slate-900">{bStats.completedProjects || 0}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Completed projects</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
            Quick actions
          </span>
          {[
            ['verification', 'Approve expert'],
            ['users', 'Suspend user'],
            ['categories', 'Create category'],
            ['case_studies', 'Publish case study'],
            ['banners', 'Add banner'],
            ['payments', 'View payment reports']
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout: 26-item Admin Sidebar + Active Section */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-xl p-2.5 shadow-xs ${
            sidebarOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <nav aria-label="Admin Panel Navigation" className="space-y-0.5">
            {ADMIN_SIDEBAR.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveSection(id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* User Statistics */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">User Statistics</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {[
                    ['Company owners', uStats.totalClients],
                    ['Technical experts', uStats.totalExperts],
                    ['New (30d)', uStats.newlyRegistered30d],
                    ['Active users', uStats.activeUsers],
                    ['Suspended', uStats.suspendedAccounts],
                    ['Pending verif.', uStats.pendingVerifications]
                  ].map(([k, v]) => (
                    <div key={k} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-slate-500">{k}</p>
                      <p className="text-lg font-bold text-slate-900 mt-0.5">{v || 0}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Business Statistics */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Business Statistics</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {[
                    ['Total projects', bStats.totalProjects],
                    ['Active projects', bStats.activeProjects],
                    ['Completed total', bStats.completedProjects],
                    ['Purchased leads', bStats.purchasedLeads],
                    ['Upcoming bookings', bStats.upcomingBookings],
                    ['Cancelled bookings', bStats.cancelledBookings]
                  ].map(([k, v]) => (
                    <div key={k} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-slate-500">{k}</p>
                      <p className="text-lg font-bold text-slate-900 mt-0.5">{v || 0}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Statistics */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-base font-bold text-slate-900">Financial Statistics</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {[
                    ['Membership rev.', `$${fStats.membershipRevenueUsd || 0}`],
                    ['Lead revenue', `$${fStats.leadRevenueUsd || 0}`],
                    ['Featured rev.', `$${fStats.featuredRevenueUsd || 0}`],
                    ['Project post rev.', `$${fStats.projectPostRevenueUsd || 0}`],
                    ['Consultation recs', fStats.consultationRecords || 0],
                    ['Refund requests', fStats.refundRequestsCount || 0]
                  ].map(([k, v]) => (
                    <div key={k} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <p className="text-slate-500">{k}</p>
                      <p className="text-lg font-bold text-slate-900 mt-0.5">{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'users' && <AdminUsersSection mode="all" onRefreshOverview={loadOverview} />}
          {activeSection === 'company_owners' && <AdminUsersSection mode="client" onRefreshOverview={loadOverview} />}
          {activeSection === 'technical_experts' && <AdminUsersSection mode="consultant" onRefreshOverview={loadOverview} />}
          {activeSection === 'verification' && <AdminVerificationSection onRefreshOverview={loadOverview} />}
          {activeSection === 'memberships' && <AdminMembershipSection onRefreshOverview={loadOverview} />}
          {activeSection === 'categories' && <AdminCategoriesSection />}
          {activeSection === 'projects' && <AdminProjectsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'leads' && <AdminLeadsSection />}
          {activeSection === 'proposals' && <AdminProposalsSection />}
          {activeSection === 'bookings' && <AdminBookingsSection />}
          {activeSection === 'messaging' && <AdminMessagingModerationSection />}
          {activeSection === 'payments' && <AdminPaymentsSection />}
          {activeSection === 'featured' && <AdminFeaturedListingsSection />}
          {activeSection === 'reviews' && <AdminReviewsSection />}
          {activeSection === 'case_studies' && <AdminCaseStudiesSection onRefreshOverview={loadOverview} />}
          {activeSection === 'banners' && <AdminBannersSection />}
          {activeSection === 'emails' && <AdminEmailsSection />}
          {activeSection === 'ai_chatbot' && <AdminAiChatbotSection />}
          {activeSection === 'support' && <AdminContactSupportSection />}
          {activeSection === 'reports' && <AdminReportsAnalyticsSection overview={overview} />}
          {activeSection === 'website' && <AdminSiteSettingsSection settingKey="website_settings" title="Website Management" />}
          {activeSection === 'seo' && <AdminSiteSettingsSection settingKey="seo_settings" title="SEO Settings" />}
          {activeSection === 'roles' && <AdminRolesAndAuditSection mode="roles" />}
          {activeSection === 'audit' && <AdminRolesAndAuditSection mode="audit" />}
          {activeSection === 'general' && <AdminSiteSettingsSection settingKey="general_settings" title="General Settings" />}
        </div>
      </div>
    </div>
  );
}

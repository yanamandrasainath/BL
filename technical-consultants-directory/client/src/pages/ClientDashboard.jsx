import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  FileCheck2,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
  Star,
  Users,
  X
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import { FindConsultantsSection } from '../components/dashboard/FindConsultantsSection';
import { AiAssistantSection } from '../components/dashboard/AiAssistantSection';
import {
  GetMatchedSection,
  MyProjectsSection,
  MyProposalsSection
} from '../components/dashboard/ProjectsAndProposalsSection';
import {
  CaseStudiesSection,
  MyConsultantsSection,
  ReviewsSection
} from '../components/dashboard/ConsultantsAndReviewsSection';
import {
  MessagesSection,
  MyBookingsSection
} from '../components/dashboard/BookingsAndMessagesSection';
import {
  CompanyProfileSection,
  HelpSupportSection,
  NotificationsSection,
  PaymentsSection,
  SettingsSection
} from '../components/dashboard/BillingProfileSettingsSection';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'find_consultants', label: 'Find Consultants', Icon: Search },
  { id: 'ai_assistant', label: 'AI Consultant Assistant', Icon: Bot },
  { id: 'projects', label: 'My Projects', Icon: FolderKanban },
  { id: 'proposals', label: 'My Proposals', Icon: FileCheck2 },
  { id: 'consultants', label: 'My Consultants', Icon: Users },
  { id: 'messages', label: 'Messages', Icon: MessageSquare },
  { id: 'bookings', label: 'My Bookings', Icon: Calendar },
  { id: 'get_matched', label: 'Get Matched', Icon: Sparkles },
  { id: 'reviews', label: 'Reviews & Ratings', Icon: Star },
  { id: 'case_studies', label: 'Case Studies', Icon: BookOpen },
  { id: 'payments', label: 'Payments & Billing', Icon: CreditCard },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'company_profile', label: 'Company Profile', Icon: Building2 },
  { id: 'help', label: 'Help & Support', Icon: HelpCircle },
  { id: 'settings', label: 'Settings', Icon: Settings }
];

function pad2(val) {
  return String(val || 0).padStart(2, '0');
}

export function ClientDashboard() {
  useSeo({
    title: 'STACKBridge – Company Owner Dashboard',
    description: 'Manage your projects, consultants, proposals, bookings, and billing.'
  });

  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [sectionContext, setSectionContext] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState(null);

  const loadOverview = async () => {
    try {
      const res = await apiFetch('/api/client/overview');
      setOverview(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const navigateSection = (sectionId, ctx = {}) => {
    setActiveSection(sectionId);
    setSectionContext(ctx);
    setSidebarOpen(false);
  };

  const stats = overview?.stats || {
    totalProjects: 0,
    activeProjects: 0,
    matchedConsultantsCount: 0,
    hiredConsultantsCount: 0,
    pendingProposalsCount: 0,
    upcomingBookingsCount: 0,
    unreadMessagesCount: 0,
    totalMessagesCount: 0,
    recentTransactionsCount: 0
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      {/* Top Workspace Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-blue-700 uppercase tracking-wider">
                STACKBridge – Company Owner Dashboard
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">Company Workspace</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                Client account
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Good morning, {user?.name || 'Business Owner'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your projects, consultants and consultations in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-800"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Dashboard Menu</span>
          </button>
        </div>

        {/* 4 Summary Tiles */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigateSection('projects')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">{pad2(stats.totalProjects)}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">My projects</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('find_consultants')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">
              {pad2(stats.matchedConsultantsCount)}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Matched consultants</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('bookings')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">
              {pad2(stats.upcomingBookingsCount)}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Upcoming bookings</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('messages')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">
              {pad2(stats.totalMessagesCount)}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Messages</p>
          </button>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
            Quick actions
          </span>
          <button
            type="button"
            onClick={() => navigateSection('projects')}
            className="px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            Post a project
          </button>
          <button
            type="button"
            onClick={() => navigateSection('find_consultants')}
            className="px-3.5 py-1.5 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
          >
            Find consultants
          </button>
          <button
            type="button"
            onClick={() => navigateSection('ai_assistant')}
            className="px-3.5 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
          >
            AI project matching
          </button>
          <button
            type="button"
            onClick={() => navigateSection('bookings')}
            className="px-3.5 py-1.5 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
          >
            Book consultation
          </button>
        </div>
      </div>

      {/* Main Layout: 16-item Sidebar + Active Content */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-xl p-2.5 shadow-xs ${
            sidebarOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <nav aria-label="Company Owner Dashboard Navigation" className="space-y-0.5">
            {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateSection(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {id === 'notifications' && (overview?.notifications?.filter((n) => !n.is_read).length > 0) && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        active ? 'bg-white text-blue-800' : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {overview.notifications.filter((n) => !n.is_read).length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 8 Overview Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Total projects posted', stats.totalProjects],
                  ['Active projects', stats.activeProjects],
                  ['Consultants matched', stats.matchedConsultantsCount],
                  ['Consultants hired', stats.hiredConsultantsCount],
                  ['Pending proposals', stats.pendingProposalsCount],
                  ['Upcoming consultations', stats.upcomingBookingsCount],
                  ['Unread messages', stats.unreadMessagesCount],
                  ['Recent transactions', stats.recentTransactionsCount]
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs"
                  >
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">{val}</p>
                  </div>
                ))}
              </div>

              {/* Activity + Appointments */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-blue-700" />
                      <span>Recent Project Activity</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateSection('projects')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      View all
                    </button>
                  </div>

                  {(overview?.recentProjects || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No projects posted yet. Use "Post a project" to get started.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {overview.recentProjects.map((p) => (
                        <div key={p.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{p.title}</span>
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-semibold">
                              {p.status}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1 line-clamp-1">{p.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-700" />
                      <span>Upcoming Appointments</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateSection('bookings')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Manage
                    </button>
                  </div>

                  {(overview?.upcomingAppointments || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No upcoming consultations scheduled yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {overview.upcomingAppointments.map((b) => (
                        <div key={b.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                          <p className="font-bold text-slate-900">{b.consultant_name}</p>
                          <p className="text-slate-600 mt-0.5">{b.topic}</p>
                          <p className="text-blue-700 font-semibold mt-1">
                            {b.booking_date} · {b.start_time}–{b.end_time}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Recommended Consultants + Notifications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Recommended Consultants</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection('find_consultants')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Browse all
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {(overview?.recommendedConsultants || []).map((c) => (
                      <div key={c.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-bold text-slate-900">{c.name}</p>
                          <p className="text-slate-600 mt-0.5">{c.roleType} · ${c.hourlyMin}–${c.hourlyMax}/hr</p>
                        </div>
                        <TierBadge tier={c.tier} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Bell className="w-4 h-4 text-blue-700" />
                      <span>Notifications & Reminders</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateSection('notifications')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      All alerts
                    </button>
                  </div>

                  {(overview?.notifications || []).length === 0 ? (
                    <p className="text-xs text-slate-500">All caught up.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {overview.notifications.map((n) => (
                        <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                          <p className="font-bold text-slate-900">{n.title}</p>
                          <p className="text-slate-600 mt-0.5">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'find_consultants' && (
            <FindConsultantsSection
              onNavigateSection={navigateSection}
              onRefreshOverview={loadOverview}
            />
          )}
          {activeSection === 'ai_assistant' && (
            <AiAssistantSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'projects' && (
            <MyProjectsSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'proposals' && (
            <MyProposalsSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'consultants' && (
            <MyConsultantsSection
              onNavigateSection={navigateSection}
              onRefreshOverview={loadOverview}
            />
          )}
          {activeSection === 'messages' && (
            <MessagesSection
              preselectedConsultantId={sectionContext.consultantId}
              onRefreshOverview={loadOverview}
            />
          )}
          {activeSection === 'bookings' && (
            <MyBookingsSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'get_matched' && (
            <GetMatchedSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'reviews' && (
            <ReviewsSection
              preselectedConsultantId={sectionContext.consultantId}
              onRefreshOverview={loadOverview}
            />
          )}
          {activeSection === 'case_studies' && <CaseStudiesSection />}
          {activeSection === 'payments' && (
            <PaymentsSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'notifications' && (
            <NotificationsSection onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'company_profile' && <CompanyProfileSection />}
          {activeSection === 'help' && (
            <HelpSupportSection onNavigateSection={navigateSection} />
          )}
          {activeSection === 'settings' && <SettingsSection />}
        </div>
      </div>
    </div>
  );
}

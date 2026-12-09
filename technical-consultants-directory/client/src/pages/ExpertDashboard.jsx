import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Bell,
  Briefcase,
  Calendar,
  Clock,
  CreditCard,
  FileCheck2,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Layers,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
  Star,
  Target,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { apiFetch, useSeo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { TierBadge } from '../components/TierBadge';
import {
  ExpertMembershipSection,
  ExpertProfileSection
} from '../components/expert/ExpertProfileAndMembership';
import {
  BrowseProjectsSection,
  ExpertProposalsSection,
  LeadMarketplaceSection,
  MyLeadsSection
} from '../components/expert/ExpertLeadsAndProjects';
import {
  ExpertClientsSection,
  ExpertWorkProjectsSection
} from '../components/expert/ExpertClientsAndWork';
import {
  AvailabilityScheduleSection,
  ExpertBookingsSection
} from '../components/expert/ExpertScheduleAndBookings';
import {
  ExpertMessagesSection,
  ExpertPortfolioSection
} from '../components/expert/ExpertMessagesAndPortfolio';
import {
  ExpertEarningsSection,
  ExpertHelpSupportSection,
  ExpertNotificationsSection,
  ExpertReviewsSection,
  ExpertSettingsSection,
  FeaturedListingSection
} from '../components/expert/ExpertEarningsFeaturedSettings';

const EXPERT_SIDEBAR = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'profile', label: 'My Professional Profile', Icon: UserCheck },
  { id: 'membership', label: 'Membership & Badges', Icon: Award },
  { id: 'lead_marketplace', label: 'Lead Marketplace', Icon: Target },
  { id: 'my_leads', label: 'My Leads', Icon: Briefcase },
  { id: 'browse_projects', label: 'Browse Projects', Icon: Search },
  { id: 'my_proposals', label: 'My Proposals', Icon: FileCheck2 },
  { id: 'my_clients', label: 'My Clients', Icon: Users },
  { id: 'my_projects', label: 'My Projects', Icon: FolderKanban },
  { id: 'messages', label: 'Messages', Icon: MessageSquare },
  { id: 'availability', label: 'Availability & Schedule', Icon: Clock },
  { id: 'bookings', label: 'Consultation Bookings', Icon: Calendar },
  { id: 'portfolio', label: 'Portfolio & Case Studies', Icon: Layers },
  { id: 'earnings', label: 'Earnings & Payments', Icon: CreditCard },
  { id: 'reviews', label: 'Reviews & Ratings', Icon: Star },
  { id: 'featured', label: 'Featured Listing', Icon: Sparkles },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'help', label: 'Help & Support', Icon: HelpCircle },
  { id: 'settings', label: 'Settings', Icon: Settings }
];

function pad2(val) {
  return String(val || 0).padStart(2, '0');
}

export function ExpertDashboard() {
  useSeo({
    title: 'STACKBridge – Technical Expert Dashboard',
    description: 'Manage your consulting practice, leads, proposals, availability, bookings, and earnings.'
  });

  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [sectionContext, setSectionContext] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState(null);

  const loadOverview = async () => {
    try {
      const res = await apiFetch('/api/expert/overview');
      setOverview(res);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const navigateSection = (id, ctx = {}) => {
    setActiveSection(id);
    setSectionContext(ctx);
    setSidebarOpen(false);
  };

  const stats = overview?.stats || {
    completedProjects: user?.consultant?.completedProjects || 0,
    activeProjects: 0,
    newLeadsCount: 0,
    purchasedLeadsCount: 0,
    submittedProposalsCount: 0,
    acceptedProposalsCount: 0,
    upcomingConsultationsCount: 0,
    totalEarnings: 0,
    avgRating: user?.consultant?.avgRating || 0,
    reviewCount: user?.consultant?.reviewCount || 0,
    profileViews: 24,
    profileCompletionPercent: 50
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      {/* Top Workspace Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-teal-700 uppercase tracking-wider">
                STACKBridge – Technical Expert Dashboard
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">Expert Workspace</span>
              <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                Consultant account
              </span>
              {user?.consultant?.tier && <TierBadge tier={user.consultant.tier} />}
              {user?.consultant?.tier === 4 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                  Home Page Exclusive Showcase
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.name || 'Technical Expert'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage your consulting business, projects and client relationships.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-800"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Expert Menu</span>
          </button>
        </div>

        {/* 4 Summary Tiles */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigateSection('lead_marketplace')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-400 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">{pad2(stats.newLeadsCount)}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">New leads</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('my_projects')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-400 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">{pad2(stats.completedProjects)}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Completed projects</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('bookings')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-400 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">{pad2(stats.upcomingConsultationsCount)}</p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Upcoming bookings</p>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('reviews')}
            className="text-left p-4 rounded-lg border border-slate-200 bg-slate-50 hover:border-teal-400 transition-colors"
          >
            <p className="text-2xl font-bold text-slate-900">
              {stats.avgRating ? Number(stats.avgRating).toFixed(1) : '0.0'}
            </p>
            <p className="text-xs font-medium text-slate-600 mt-0.5">Average rating</p>
          </button>
        </div>

        {/* Quick Actions */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
            Quick actions
          </span>
          <button
            type="button"
            onClick={() => navigateSection('profile')}
            className="px-3.5 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => navigateSection('availability')}
            className="px-3.5 py-1.5 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
          >
            Set Availability
          </button>
          <button
            type="button"
            onClick={() => navigateSection('browse_projects')}
            className="px-3.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            Browse Projects
          </button>
          <button
            type="button"
            onClick={() => navigateSection('lead_marketplace')}
            className="px-3.5 py-1.5 rounded-md bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold"
          >
            View Leads
          </button>
        </div>
      </div>

      {/* Main Layout: 19-item Sidebar + Active Section */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-xl p-2.5 shadow-xs ${
            sidebarOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <nav aria-label="Technical Expert Dashboard Navigation" className="space-y-0.5">
            {EXPERT_SIDEBAR.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateSection(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0">
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {overview?.membershipReminder && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{overview.membershipReminder}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigateSection('membership')}
                    className="px-3 py-1 rounded bg-amber-900 text-white font-semibold"
                  >
                    Manage Plan
                  </button>
                </div>
              )}

              {/* Profile Completion Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <span>Profile Completion</span>
                    <span>{stats.profileCompletionPercent}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-700 rounded-full"
                      style={{ width: `${stats.profileCompletionPercent}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateSection('profile')}
                  className="px-3.5 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Complete Profile
                </button>
              </div>

              {/* 10 Overview Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  ['Total completed projects', stats.completedProjects],
                  ['Active projects', stats.activeProjects],
                  ['New client leads', stats.newLeadsCount],
                  ['Purchased leads', stats.purchasedLeadsCount],
                  ['Submitted proposals', stats.submittedProposalsCount],
                  ['Accepted proposals', stats.acceptedProposalsCount],
                  ['Upcoming consultations', stats.upcomingConsultationsCount],
                  ['Total earnings', `$${stats.totalEarnings}`],
                  ['Average client rating', `${stats.avgRating || 0} ★`],
                  ['Profile views', stats.profileViews]
                ].map(([label, val]) => (
                  <div key={label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs">
                    <p className="text-[11px] font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Recent Client Enquiries</h2>
                    <button type="button" onClick={() => navigateSection('my_leads')} className="text-xs font-semibold text-teal-700 hover:underline">
                      View leads
                    </button>
                  </div>
                  {(overview?.recentEnquiries || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No client enquiries yet.</p>
                  ) : (
                    overview.recentEnquiries.map((e) => (
                      <div key={e.match_id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{e.title}</span>
                          <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-semibold">{e.lead_status}</span>
                        </div>
                        <p className="text-slate-500 mt-0.5">${e.budget_min}–${e.budget_max}/hr · {e.sub_category}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Upcoming Meetings</h2>
                    <button type="button" onClick={() => navigateSection('bookings')} className="text-xs font-semibold text-teal-700 hover:underline">
                      All bookings
                    </button>
                  </div>
                  {(overview?.upcomingMeetings || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No upcoming consultations booked yet.</p>
                  ) : (
                    overview.upcomingMeetings.map((m) => (
                      <div key={m.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <p className="font-bold text-slate-900">{m.client_name}</p>
                        <p className="text-slate-600">{m.topic}</p>
                        <p className="text-teal-700 font-semibold mt-0.5">{m.booking_date} · {m.start_time}–{m.end_time}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Latest Project Opportunities</h2>
                  <button type="button" onClick={() => navigateSection('browse_projects')} className="text-xs font-semibold text-teal-700 hover:underline">
                    Browse all
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(overview?.latestProjects || []).map((p) => (
                    <div key={p.id} className="p-3 rounded-lg border border-slate-200 text-xs">
                      <p className="font-bold text-slate-900">{p.title}</p>
                      <p className="text-slate-600 mt-0.5 line-clamp-2">{p.description}</p>
                      <p className="text-slate-500 mt-1">${p.budget_min}–${p.budget_max}/hr · {p.sub_category}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'profile' && <ExpertProfileSection onRefreshOverview={loadOverview} />}
          {activeSection === 'membership' && <ExpertMembershipSection onRefreshOverview={loadOverview} />}
          {activeSection === 'lead_marketplace' && (
            <LeadMarketplaceSection onNavigateSection={navigateSection} onRefreshOverview={loadOverview} />
          )}
          {activeSection === 'my_leads' && <MyLeadsSection />}
          {activeSection === 'browse_projects' && <BrowseProjectsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'my_proposals' && <ExpertProposalsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'my_clients' && <ExpertClientsSection onNavigateSection={navigateSection} />}
          {activeSection === 'my_projects' && <ExpertWorkProjectsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'messages' && (
            <ExpertMessagesSection
              preselectedClientId={sectionContext.recipientUserId}
              onNavigateSection={navigateSection}
              onRefreshOverview={loadOverview}
            />
          )}
          {activeSection === 'availability' && <AvailabilityScheduleSection />}
          {activeSection === 'bookings' && <ExpertBookingsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'portfolio' && <ExpertPortfolioSection />}
          {activeSection === 'earnings' && <ExpertEarningsSection />}
          {activeSection === 'reviews' && <ExpertReviewsSection />}
          {activeSection === 'featured' && <FeaturedListingSection onRefreshOverview={loadOverview} />}
          {activeSection === 'notifications' && <ExpertNotificationsSection onRefreshOverview={loadOverview} />}
          {activeSection === 'help' && <ExpertHelpSupportSection />}
          {activeSection === 'settings' && <ExpertSettingsSection />}
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSeo } from '../lib/api';
import { ClientDashboard } from './ClientDashboard';
import { ExpertDashboard } from './ExpertDashboard';

export function DashboardPage() {
  useSeo({
    title: 'Dashboard — StackBridge',
    description: 'Manage your StackBridge workspace.'
  });

  const { user, loading } = useAuth();

  if (loading) {
    return (
      <section className="max-w-5xl mx-auto px-3 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Loading dashboard...
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/sign-in" replace />;
  }

  if (user.role === 'consultant') {
    return <ExpertDashboard />;
  }

  return <ClientDashboard />;
}

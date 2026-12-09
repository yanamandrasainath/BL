import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { SignInPage } from './pages/SignInPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { AiAdvisorPage } from './pages/AiAdvisorPage';

function MenuSectionPlaceholder({ title }) {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 py-12">
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      </div>
    </section>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/on-boarded-projects"
              element={<Navigate to="/#on-boarded-projects" replace />}
            />
            <Route
              path="/technical-expertise"
              element={<Navigate to="/#technical-expertise" replace />}
            />
            <Route
              path="/ai-advisor"
              element={<AiAdvisorPage />}
            />
            <Route
              path="/marketplace/experts"
              element={<MenuSectionPlaceholder title="Browse Experts" />}
            />
            <Route
              path="/marketplace/needs/new"
              element={<Navigate to="/sign-in?role=client" replace />}
            />
            <Route
              path="/marketplace/expert"
              element={<Navigate to="/sign-in?role=consultant" replace />}
            />
            <Route path="/get-matched" element={<Navigate to="/sign-in?role=client" replace />} />
            <Route path="/plans" element={<Navigate to="/sign-in?role=consultant" replace />} />
            <Route path="/case-studies" element={<Navigate to="/#on-boarded-projects" replace />} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

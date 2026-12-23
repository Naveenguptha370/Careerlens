import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { MarketingLayout } from '@/layouts/MarketingLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { LandingPage } from '@/pages/LandingPage';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from '@/pages/AuthPages';
import { PrivacyPolicyPage, TermsPage } from '@/pages/LegalPages';
import { DashboardPage } from '@/pages/DashboardPage';
import { ResumeAnalysisResultsPage, ResumeAnalyzerPage, ResumesPage, ResumeUploadPage } from '@/pages/ResumePages';
import { JobMatcherPage, JobMatchResultsPage } from '@/pages/MatcherPages';
import { LearningGoalsPage, SkillGapPage, SkillsPage } from '@/pages/SkillPages';
import { ApplicationDetailPage, ApplicationsPage, ApplicationTimelinePage } from '@/pages/ApplicationPages';
import { JobDiscoveryPage, SavedJobsPage } from '@/pages/JobPages';
import { InterviewsPage, MockInterviewPage } from '@/pages/InterviewPages';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { CareerIntelligencePage } from '@/pages/CareerIntelligencePage';
import { NotificationsPage, ProfilePage, SettingsPage } from '@/pages/AccountPages';
import { AdminAnalyticsPage, AdminDashboardPage, AdminUsersPage } from '@/pages/AdminPages';
import { Skeleton } from '@/components/ui';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="p-8"><Skeleton className="h-64" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="p-8"><Skeleton className="h-64" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public / Marketing */}
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* Authenticated User Workspace */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/resumes" element={<ResumesPage />} />
          <Route path="/resumes/upload" element={<ResumeUploadPage />} />
          <Route path="/analyzer" element={<ResumeAnalyzerPage />} />
          <Route path="/analyzer/:resumeId" element={<ResumeAnalysisResultsPage />} />
          <Route path="/matcher" element={<JobMatcherPage />} />
          <Route path="/matcher/:id" element={<JobMatchResultsPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/skills/gap" element={<SkillGapPage />} />
          <Route path="/learning-goals" element={<LearningGoalsPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/applications/:id/timeline" element={<ApplicationTimelinePage />} />
          <Route path="/jobs" element={<JobDiscoveryPage />} />
          <Route path="/jobs/saved" element={<SavedJobsPage />} />
          <Route path="/interviews" element={<InterviewsPage />} />
          <Route path="/interviews/:id/mock" element={<MockInterviewPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/career-intelligence" element={<CareerIntelligencePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Admin */}
          <Route path="/admin" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
          <Route path="/admin/analytics" element={<AdminRoute><AdminAnalyticsPage /></AdminRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;

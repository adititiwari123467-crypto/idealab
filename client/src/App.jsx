import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

import LandingPage from './pages/LandingPage.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import OverviewPage from './pages/dashboard/OverviewPage.jsx';
import AdmissionAssistantPage from './pages/dashboard/AdmissionAssistantPage.jsx';
import StudentManagementPage from './pages/dashboard/StudentManagementPage.jsx';
import PerformancePredictionPage from './pages/dashboard/PerformancePredictionPage.jsx';
import ResumeAnalyzerPage from './pages/dashboard/ResumeAnalyzerPage.jsx';
import CareerRecommendationsPage from './pages/dashboard/CareerRecommendationsPage.jsx';
import LearningRoadmapPage from './pages/dashboard/LearningRoadmapPage.jsx';
import InterviewPreparationPage from './pages/dashboard/InterviewPreparationPage.jsx';
import ProfilePage from './pages/dashboard/ProfilePage.jsx';
import SettingsPage from './pages/dashboard/SettingsPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070B19]">
        <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OverviewPage />} />
                <Route path="admission-assistant" element={<AdmissionAssistantPage />} />
                <Route path="student-management" element={<StudentManagementPage />} />
                <Route path="performance-prediction" element={<PerformancePredictionPage />} />
                <Route path="resume-analyzer" element={<ResumeAnalyzerPage />} />
                <Route path="career-recommendations" element={<CareerRecommendationsPage />} />
                <Route path="learning-roadmap" element={<LearningRoadmapPage />} />
                <Route path="interview-preparation" element={<InterviewPreparationPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

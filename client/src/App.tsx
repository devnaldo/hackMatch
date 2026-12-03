import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { useNotificationStore } from './store/notificationStore';
import { getSocket, disconnectSocket } from './utils/socket';
import Navbar from './components/Navbar';
import ServerStatusBanner from './components/ServerStatusBanner';
import CommandPalette from './components/CommandPalette';
import Toaster from './components/Toaster';
import RouteFallback from './components/RouteFallback';
import { ProtectedRoute } from './components/ProtectedRoute';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));
const HackathonsPage = lazy(() => import('./pages/HackathonsPage'));
const HackathonDetailPage = lazy(() => import('./pages/HackathonDetailPage'));
const BrowseTeamsPage = lazy(() => import('./pages/BrowseTeamsPage'));
const TeamDetailPage = lazy(() => import('./pages/TeamDetailPage'));
const CreateTeamPage = lazy(() => import('./pages/CreateTeamPage'));
const MyTeamPage = lazy(() => import('./pages/MyTeamPage'));
const FindTeammatesPage = lazy(() => import('./pages/FindTeammatesPage'));
const ProjectIdeasPage = lazy(() => import('./pages/ProjectIdeasPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

const App: React.FC = () => {
  const { isAuthenticated, token, fetchCurrentUser, user } = useAuthStore();
  const { addNotification, fetchNotifications } = useNotificationStore();

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    if (!isAuthenticated || !token || !user) {
      disconnectSocket();
      return;
    }

    const socket = getSocket(token);
    if (!socket.connected) {
      socket.connect();
    }

    socket.emit('join_room');

    socket.on('receive_notification', addNotification);
    socket.on('badge_update', fetchNotifications);

    return () => {
      socket.off('receive_notification');
      socket.off('badge_update');
    };
  }, [isAuthenticated, token, user, addNotification, fetchNotifications]);

  return (
    <Router>
      <div className="flex min-h-screen flex-col bg-ink text-fg">
        <ServerStatusBanner />
        <Navbar />
        <CommandPalette />
        <Toaster />
        <main className="flex-grow">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/profile/:id" element={<UserProfilePage />} />
              <Route path="/hackathons" element={<HackathonsPage />} />
              <Route path="/hackathons/:id" element={<HackathonDetailPage />} />
              <Route path="/ideas" element={<ProjectIdeasPage />} />

              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/teams" element={<ProtectedRoute><BrowseTeamsPage /></ProtectedRoute>} />
              <Route path="/teams/:id" element={<ProtectedRoute><TeamDetailPage /></ProtectedRoute>} />
              <Route path="/teams/create" element={<ProtectedRoute><CreateTeamPage /></ProtectedRoute>} />
              <Route path="/my-team" element={<ProtectedRoute><MyTeamPage /></ProtectedRoute>} />
              <Route path="/match" element={<ProtectedRoute><FindTeammatesPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </Router>
  );
};

export default App;

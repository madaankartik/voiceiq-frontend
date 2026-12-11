import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Calls from './pages/Calls';
import Upload from './pages/Upload';
import CallDetail from './pages/CallDetail';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { PrivacyPolicy, TermsOfService } from './pages/Legal';

function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
    </div>
  );
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return user ? <AppLayout><Dashboard /></AppLayout> : <Landing />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  return user ? <Navigate to="/" replace /> : children;
}

function InApp({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
      <Route path="/privacy" element={<div className="min-h-screen bg-white px-4 sm:px-6"><PrivacyPolicy /></div>} />
      <Route path="/terms" element={<div className="min-h-screen bg-white px-4 sm:px-6"><TermsOfService /></div>} />
      <Route path="/calls" element={<InApp><Calls /></InApp>} />
      <Route path="/upload" element={<InApp><Upload /></InApp>} />
      <Route path="/call/:id" element={<InApp><CallDetail /></InApp>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { borderRadius: '12px', fontSize: '14px', boxShadow: '0 10px 30px -10px rgba(15,23,42,.25)' },
          }}
        />
      </AuthProvider>
    </Router>
  );
}

export default App;

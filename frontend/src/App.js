import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './components/landing/LandingPage';
import PreRegistrationForm from './components/pre-registration/PreRegistrationForm';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import RegistrationForm from './components/forms/RegistrationForm';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { supabase } from './supabaseClient';
import './App.css';

// Toast Context for global notifications
export const ToastContext = React.createContext();

// ScrollToTop component
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return null;
};

// Toast Provider
const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'info', title = '') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type, title }]);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 5000);

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const toastIcons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      {/* Toast Container */}
      <div className="toast-container">
        {toasts.map(({ id, message, type, title }) => (
          <div key={id} className={`toast toast-${type}`}>
            <span className="toast-icon">{toastIcons[type] || 'ℹ️'}</span>
            <div className="toast-content">
              {title && <div className="toast-title">{title}</div>}
              <div className="toast-message">{message}</div>
            </div>
            <button
              className="toast-close"
              onClick={() => removeToast(id)}
              aria-label="Fermer la notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// Main App Component
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  useEffect(() => {
    // Simulate loading progress for better UX
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 90) progress = 90;
      setLoadingProgress(Math.min(progress, 90));
    }, 200);

    // Check session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setUser(session?.user || null);
        setLoadingProgress(100);
        setTimeout(() => setLoading(false), 300);
      })
      .catch(() => {
        setLoadingProgress(100);
        setTimeout(() => setLoading(false), 300);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => {
      clearInterval(interval);
      subscription.unsubscribe();
    };
  }, []);

  // Enhanced logout handler
  const handleLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      // Clear any stored session data
      localStorage.removeItem('onip_form_draft');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <img src="/onip-logo.png" alt="ONIP - Office National d'Identification de la Population" className="loading-logo" />
        <div className="loading-spinner"></div>
        <p className="loading-text">Chargement de votre espace sécurisé</p>
        <p className="loading-subtext">Veuillez patienter...</p>
        <div className="loading-progress">
          <div 
            className="loading-progress-bar" 
            style={{ width: `${loadingProgress}%` }}
          />
        </div>
        <div className="loading-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/pre-register" element={<PreRegistrationForm />} />
            
            {/* Auth Routes */}
            <Route 
              path="/login" 
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Login onLogin={setUser} />
                )
              } 
            />
            <Route 
              path="/signup" 
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Signup onSignup={setUser} />
                )
              } 
            />
            
            {/* Protected Routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <RegistrationForm 
                    onSuccess={() => {}} 
                    onLogout={handleLogout}
                    user={user}
                  />
                </ProtectedRoute>
              } 
            />
            
            {/* Catch all - redirect to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
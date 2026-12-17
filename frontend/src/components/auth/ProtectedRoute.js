import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import Login from './Login';
import Signup from './Signup';

const ProtectedRoute = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
      } catch (error) {
        console.error('Session check error:', error);
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        setRedirecting(true);
        setTimeout(() => setRedirecting(false), 500);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = (user) => {
    setSession(user);
    setRedirecting(true);
    setTimeout(() => setRedirecting(false), 500);
  };

  const handleSignup = (user) => {
    setSession(user);
    setShowLogin(true);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Chargement de votre espace sécurisé...</p>
        <span style={{ fontSize: '12px', opacity: 0.6, marginTop: '8px' }}>
          Office National d'Identification de la Population
        </span>
      </div>
    );
  }

  if (!session) {
    return showLogin ? (
      <Login 
        onLogin={handleLogin} 
        onSwitchToSignup={() => setShowLogin(false)} 
      />
    ) : (
      <Signup 
        onSignup={handleSignup} 
        onSwitchToLogin={() => setShowLogin(true)} 
      />
    );
  }

  if (redirecting) {
    return (
      <div className="loading-container" style={{ minHeight: '200px' }}>
        <div className="loading-spinner"></div>
        <p>Redirection vers votre tableau de bord...</p>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
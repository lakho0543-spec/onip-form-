import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const [stats, setStats] = useState({ users: 0, countries: 0, years: 0 });
  const buttonRef = useRef(null);

  // Animation on mount
  useEffect(() => {
    setIsVisible(true);
  }, []);

  // Animated counter for stats
  useEffect(() => {
    const targetStats = { users: 15243, countries: 12, years: 25 };
    const duration = 2000;
    const startTime = Date.now();

    const animateStats = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      setStats({
        users: Math.floor(progress * targetStats.users),
        countries: Math.floor(progress * targetStats.countries),
        years: Math.floor(progress * targetStats.years)
      });

      if (progress < 1) {
        requestAnimationFrame(animateStats);
      }
    };

    animateStats();
  }, []);

  // Ripple effect on button click
  const handleRipple = (e) => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    button.appendChild(ripple);

    setTimeout(() => {
      ripple.remove();
    }, 600);
  };

  const handleLoginClick = (e) => {
    handleRipple(e);
    setTimeout(() => {
      navigate('/pre-register');
    }, 300);
  };

  return (
    <div className="landing-container">
      {/* Animated Background Particles */}
      <div className="particles-container">
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
        <div className="particle"></div>
      </div>

      {/* Decorative Flag */}
      <div className="flag-decoration">🇨🇩</div>

      {/* ===== HEADER ===== */}
      <header className={`landing-header ${isVisible ? 'visible' : ''}`}>
        <div className="header-content">
          <div className="logo-container">
            <img
              src="/onip-logo.png"
              alt="Logo ONIP - Office National d'Identification de la Population"
              className="header-logo"
            />
            <div className="logo-text">
              <h1>ONIP RDC</h1>
              <p className="tagline">
                Office National d'<span>Identification</span> de la Population
              </p>
            </div>
          </div>
          <div className="header-badge">
            <span className="badge-flag">🇨🇩</span>
            <span className="badge">République Démocratique du Congo</span>
          </div>
        </div>
      </header>

      {/* ===== BODY ===== */}
      <main className="landing-body">
        <div className="main-icon">🪪</div>

        <h2>
          <span className="highlight">Portail d'Identification</span>
          <br />
          des Congolais de l'Étranger
        </h2>

        <p className="subtitle">
          Simplifiez votre processus d'identification en toute sécurité
        </p>

        <p className="description">
          Le portail officiel de l'ONIP pour les Congolais vivant à l'étranger.
          Inscrivez-vous et recevez votre numéro d'identification national.
        </p>

        {/* Stats */}
        <div className="stats-container">
          <div className="stat-item">
            <span className="stat-number">{stats.users.toLocaleString()}+</span>
            <span className="stat-label">Identifiés</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.countries}</span>
            <span className="stat-label">Pays couverts</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.years}+</span>
            <span className="stat-label">Années d'excellence</span>
          </div>
        </div>

        {/* Login Button */}
        <button
          ref={buttonRef}
          className="login-btn"
          onClick={handleLoginClick}
          aria-label="Commencer le processus d'identification"
        >
          <span className="btn-icon">→</span>
          <span className="btn-text">Commencer</span>
        </button>

        {/* Trust Badges */}
        <div className="trust-badges">
          <span className="trust-badge">
            <span className="badge-icon">🔒</span>
            Sécurisé
          </span>
          <span className="trust-badge">
            <span className="badge-icon">⚡</span>
            Rapide & Simple
          </span>
          <span className="trust-badge">
            <span className="badge-icon">🏛️</span>
            Officiel ONIP
          </span>
          <span className="trust-badge">
            <span className="badge-icon">🌍</span>
            24/7 Accessible
          </span>
        </div>
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="landing-footer">
        <div className="footer-content">
          <span>
            © {new Date().getFullYear()} ONIP - République Démocratique du Congo
          </span>
          <div className="footer-links">
            <a href="/privacy">Confidentialité</a>
            <a href="/terms">Conditions</a>
            <a href="/contact">Contact</a>
            <a href="/faq">FAQ</a>
          </div>
          <span className="footer-flag">🇨🇩</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
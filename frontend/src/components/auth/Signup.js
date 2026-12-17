import React, { useState, useEffect } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { supabase } from '../../supabaseClient';
import './Auth.css';

const Signup = ({ onSignup, onSwitchToLogin }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [captchaValue, setCaptchaValue] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '' });
  const [touched, setTouched] = useState({});

  // Password strength checker
  useEffect(() => {
    const pwd = formData.password;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score++;

    const strengthMap = {
      0: { label: 'Très faible', class: 'weak' },
      1: { label: 'Faible', class: 'weak' },
      2: { label: 'Moyen', class: 'medium' },
      3: { label: 'Fort', class: 'strong' },
      4: { label: 'Très fort', class: 'strong' },
      5: { label: 'Excellent', class: 'strong' }
    };

    setPasswordStrength({
      score,
      label: pwd ? strengthMap[score].label : '',
      class: pwd ? strengthMap[score].class : ''
    });
  }, [formData.password]);

  const validatePassword = (pwd) => {
    if (pwd.length < 8) {
      return "Le mot de passe doit contenir au moins 8 caractères";
    }
    if (!/[A-Z]/.test(pwd)) {
      return "Le mot de passe doit contenir au moins une majuscule";
    }
    if (!/[a-z]/.test(pwd)) {
      return "Le mot de passe doit contenir au moins une minuscule";
    }
    if (!/[0-9]/.test(pwd)) {
      return "Le mot de passe doit contenir au moins un chiffre";
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) {
      return "Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*)";
    }
    return null;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Validate full name
    if (formData.fullName.trim().length < 2) {
      setError('Veuillez entrer votre nom complet');
      setLoading(false);
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Veuillez entrer une adresse email valide');
      setLoading(false);
      return;
    }

    // Validate password
    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }

    // Validate password confirmation
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      setLoading(false);
      return;
    }

    // Validate CAPTCHA
    if (!captchaValue) {
      setError('Veuillez vérifier que vous n\'êtes pas un robot');
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName.trim(),
          }
        }
      });

      if (error) throw error;

      setSuccess('✅ Compte créé avec succès ! Un email de confirmation vous a été envoyé.');
      
      // Reset form
      setFormData({ fullName: '', email: '', password: '', confirmPassword: '' });
      setCaptchaValue(null);
      
      setTimeout(() => {
        onSwitchToLogin();
      }, 4000);

    } catch (err) {
      let errorMessage = err.message;
      if (err.message.includes('User already registered')) {
        errorMessage = 'Cette adresse email est déjà utilisée. Veuillez vous connecter.';
      } else if (err.message.includes('Password should be at least')) {
        errorMessage = 'Le mot de passe doit contenir au moins 8 caractères.';
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="logo-wrapper">
            <img src="/onip-logo.png" alt="Logo ONIP - Office National d'Identification de la Population" />
          </div>
          <h2>Créer un compte</h2>
          <p className="subtitle">
            Inscrivez-vous pour accéder à vos <span>services d'identification</span>
          </p>
        </div>

        <form onSubmit={handleSignup} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="signup-fullname">
              Nom complet <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input
                id="signup-fullname"
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                placeholder="Votre nom et prénom"
                autoComplete="name"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="signup-email">
              Adresse email <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">📧</span>
              <input
                id="signup-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="exemple@email.com"
                autoComplete="email"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="signup-password">
              Mot de passe <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                autoComplete="new-password"
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                tabIndex="-1"
              >
                {showPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
            
            {formData.password && (
              <div className="password-strength">
                {[...Array(5)].map((_, i) => (
                  <div 
                    key={i}
                    className={`strength-bar ${i < passwordStrength.score ? `active ${passwordStrength.class}` : ''}`}
                  />
                ))}
                <span style={{ 
                  fontSize: '11px', 
                  marginLeft: '8px', 
                  color: passwordStrength.score >= 3 ? '#10B981' : passwordStrength.score >= 2 ? '#F59E0B' : '#EF4444',
                  fontWeight: '500'
                }}>
                  {passwordStrength.label}
                </span>
              </div>
            )}
            
            <small className="password-hint">
              <span className="hint-icon">💡</span>
              Minimum 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="signup-confirm">
              Confirmer le mot de passe <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">🔐</span>
              <input
                id="signup-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                placeholder="Confirmez votre mot de passe"
                autoComplete="new-password"
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                tabIndex="-1"
              >
                {showConfirmPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
            {touched.confirmPassword && formData.confirmPassword && formData.password !== formData.confirmPassword && (
              <span style={{ color: '#EF4444', fontSize: '12px', marginTop: '4px' }}>
                ⚠️ Les mots de passe ne correspondent pas
              </span>
            )}
          </div>

          <div className="form-group recaptcha-wrapper">
            <ReCAPTCHA
              sitekey={process.env.REACT_APP_RECAPTCHA_SITE_KEY || '6Lcy46ksAAAAAGgZYtVpWdjt7qux4FTXYBmy08Rc'}
              onChange={(value) => setCaptchaValue(value)}
              theme="light"
            />
          </div>

          {error && (
            <div className="error-message">
              <span className="message-icon">⚠️</span>
              {error}
            </div>
          )}
          
          {success && (
            <div className="success-message">
              <span className="message-icon">✅</span>
              {success}
            </div>
          )}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner"></span>
                Création du compte...
              </>
            ) : (
              'Créer mon compte'
            )}
          </button>
        </form>

        <div className="auth-footer">
          Déjà un compte ?
          <button 
            className="link-btn" 
            onClick={onSwitchToLogin}
            disabled={loading}
          >
            Se connecter
          </button>
        </div>
      </div>
    </div>
  );
};

export default Signup;
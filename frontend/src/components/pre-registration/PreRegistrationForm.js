import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import './PreRegistrationForm.css';

const PreRegistrationForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    last_name: '',
    first_name: '',
    phone: '',
    country: '',
    city: '',
    email: '',
    address: '',
    passport_1: null,
    passport_2: null,
    passport_3: null,
    terms_accepted: false
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [fileNames, setFileNames] = useState({});
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);

  // Auto-hide error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Scroll to error
  useEffect(() => {
    if (error && formRef.current) {
      const errorElement = formRef.current.querySelector('.error-message');
      if (errorElement) {
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [error]);

  const validateField = (name, value) => {
    switch (name) {
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) return 'Veuillez entrer une adresse email valide';
        return '';
      case 'phone':
        if (value.length < 8) return 'Le numéro de téléphone doit contenir au moins 8 chiffres';
        return '';
      case 'last_name':
      case 'first_name':
        if (value.length < 2) return 'Ce champ doit contenir au moins 2 caractères';
        return '';
      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === 'file') {
      const file = files[0];
      setFormData(prev => ({ ...prev, [name]: file }));
      if (file) {
        setFileNames(prev => ({ ...prev, [name]: file.name }));
      }
      // Clear error for this field
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    } else {
      const newValue = type === 'checkbox' ? checked : value;
      setFormData(prev => ({ ...prev, [name]: newValue }));

      // Validate field on change
      if (touched[name]) {
        const errorMsg = validateField(name, newValue);
        setFieldErrors(prev => ({ ...prev, [name]: errorMsg }));
      }

      // Clear general error
      if (error) setError('');
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    const errorMsg = validateField(name, value);
    setFieldErrors(prev => ({ ...prev, [name]: errorMsg }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate all fields
    const errors = {};
    const required = ['last_name', 'first_name', 'phone', 'country', 'city', 'email', 'address'];

    for (const field of required) {
      if (!formData[field]) {
        errors[field] = 'Ce champ est requis';
      } else {
        const errorMsg = validateField(field, formData[field]);
        if (errorMsg) errors[field] = errorMsg;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Veuillez corriger les erreurs ci-dessous');
      setLoading(false);
      return;
    }

    // Validate terms
    if (!formData.terms_accepted) {
      setError('Veuillez accepter les termes d\'utilisation');
      setLoading(false);
      return;
    }

    // Upload passport files
    try {
      const passportUrls = [];
      const uploadPromises = [];

      for (let i = 1; i <= 3; i++) {
        const file = formData[`passport_${i}`];
        if (file) {
          const fileExt = file.name.split('.').pop();
          const fileName = `${Date.now()}_${i}.${fileExt}`;
          const filePath = `passports/${formData.email.replace(/[^a-zA-Z0-9]/g, '_')}/${fileName}`;

          const uploadPromise = supabase.storage
            .from('passports')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: false
            })
            .then(({ error, data }) => {
              if (error) throw error;
              return data.path;
            });

          uploadPromises.push(uploadPromise);
        } else {
          uploadPromises.push(null);
        }
      }

      const uploadedPaths = await Promise.all(uploadPromises);

      // Get public URLs
      for (const path of uploadedPaths) {
        if (path) {
          const { data: { publicUrl } } = supabase.storage
            .from('passports')
            .getPublicUrl(path);
          passportUrls.push(publicUrl);
        } else {
          passportUrls.push(null);
        }
      }

      // Submit application
      const { error: insertError } = await supabase
        .from('pre_applications')
        .insert([{
          last_name: formData.last_name.trim(),
          first_name: formData.first_name.trim(),
          phone: formData.phone.trim(),
          country: formData.country.trim(),
          city: formData.city.trim(),
          email: formData.email.trim().toLowerCase(),
          address: formData.address.trim(),
          passport_1: passportUrls[0] || null,
          passport_2: passportUrls[1] || null,
          passport_3: passportUrls[2] || null,
          status: 'pending',
          submitted_at: new Date().toISOString()
        }]);

      if (insertError) throw insertError;

      // Success!
      setSuccess(true);
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err) {
      console.error('Submission error:', err);
      let errorMessage = err.message || 'Une erreur est survenue lors de l\'envoi';

      // User-friendly error messages
      if (err.message?.includes('duplicate key')) {
        errorMessage = 'Cette adresse email est déjà enregistrée. Veuillez utiliser une autre adresse.';
      } else if (err.message?.includes('storage')) {
        errorMessage = 'Erreur lors du téléchargement des fichiers. Veuillez réessayer.';
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="success-container">
        <div className="success-icon">✅</div>
        <h2>Votre demande a été soumise avec succès</h2>
        <p>
          Vous serez contacté dans les <strong>48 heures</strong> pour poursuivre
          votre processus d'identification.
        </p>
        <button onClick={() => window.location.href = '/'} className="btn-home">
          🏠 Retour à l'accueil
        </button>
        <div className="decorative-flag">🇨🇩</div>
      </div>
    );
  }

  return (
    <div className="pre-reg-container">
      <div className="pre-reg-card">
        <div className="pre-reg-header">
          <span className="header-icon">🪪</span>
          <h2><span className="flag">🇨🇩</span> Inscription - Congolais de l'Étranger</h2>
          <p>
            Veuillez remplir ce formulaire pour commencer votre processus
            d'identification officielle
          </p>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="pre-reg-form" noValidate>
          {/* Row 1: Last Name & First Name */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="last_name">
                Nom <span className="required">*</span>
              </label>
              <input
                id="last_name"
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="Votre nom de famille"
                autoComplete="family-name"
                disabled={loading}
                className={fieldErrors.last_name ? 'error' : ''}
              />
              {fieldErrors.last_name && (
                <span className="field-error">{fieldErrors.last_name}</span>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="first_name">
                Prénom <span className="required">*</span>
              </label>
              <input
                id="first_name"
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="Votre prénom"
                autoComplete="given-name"
                disabled={loading}
                className={fieldErrors.first_name ? 'error' : ''}
              />
              {fieldErrors.first_name && (
                <span className="field-error">{fieldErrors.first_name}</span>
              )}
            </div>
          </div>

          {/* Row 2: Phone & Country */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="phone">
                Téléphone <span className="required">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="+243 812 345 678"
                autoComplete="tel"
                disabled={loading}
                className={fieldErrors.phone ? 'error' : ''}
              />
              {fieldErrors.phone && (
                <span className="field-error">{fieldErrors.phone}</span>
              )}
              <span className="field-hint">Format: +243 812 345 678</span>
            </div>
            <div className="form-group">
              <label htmlFor="country">
                Pays <span className="required">*</span>
              </label>
              <input
                id="country"
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="Votre pays de résidence"
                autoComplete="country-name"
                disabled={loading}
                className={fieldErrors.country ? 'error' : ''}
              />
              {fieldErrors.country && (
                <span className="field-error">{fieldErrors.country}</span>
              )}
            </div>
          </div>

          {/* Row 3: City & Email */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">
                Ville <span className="required">*</span>
              </label>
              <input
                id="city"
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="Votre ville"
                autoComplete="address-level2"
                disabled={loading}
                className={fieldErrors.city ? 'error' : ''}
              />
              {fieldErrors.city && (
                <span className="field-error">{fieldErrors.city}</span>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="email">
                Email <span className="required">*</span>
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                required
                placeholder="exemple@email.com"
                autoComplete="email"
                disabled={loading}
                className={fieldErrors.email ? 'error' : ''}
              />
              {fieldErrors.email && (
                <span className="field-error">{fieldErrors.email}</span>
              )}
            </div>
          </div>

          {/* Address */}
          <div className="form-group">
            <label htmlFor="address">
              Adresse complète <span className="required">*</span>
            </label>
            <textarea
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              onBlur={handleBlur}
              required
              rows="3"
              placeholder="Votre adresse complète (rue, numéro, code postal)"
              disabled={loading}
              className={fieldErrors.address ? 'error' : ''}
            />
            {fieldErrors.address && (
              <span className="field-error">{fieldErrors.address}</span>
            )}
          </div>

          {/* Passport Upload */}
          <div className="form-group">
            <label>
              📄 Joindre les copies scannées du passeport
              <span className="field-hint"> (format PDF, JPG, PNG)</span>
            </label>
            <div className="file-upload-group">
              <div className="file-upload">
                <label htmlFor="passport_1">Page 1 (Informations)</label>
                <input
                  id="passport_1"
                  type="file"
                  name="passport_1"
                  onChange={handleChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  disabled={loading}
                />
                {fileNames.passport_1 && (
                  <span className="file-name">📎 {fileNames.passport_1}</span>
                )}
              </div>
              <div className="file-upload">
                <label htmlFor="passport_2">Page 2 (Visa/Entrée)</label>
                <input
                  id="passport_2"
                  type="file"
                  name="passport_2"
                  onChange={handleChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  disabled={loading}
                />
                {fileNames.passport_2 && (
                  <span className="file-name">📎 {fileNames.passport_2}</span>
                )}
              </div>
              <div className="file-upload">
                <label htmlFor="passport_3">Page 3 (Page supplémentaire)</label>
                <input
                  id="passport_3"
                  type="file"
                  name="passport_3"
                  onChange={handleChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  disabled={loading}
                />
                {fileNames.passport_3 && (
                  <span className="file-name">📎 {fileNames.passport_3}</span>
                )}
              </div>
            </div>
          </div>

          {/* Terms */}
          <div className="form-group checkbox">
            <label>
              <input
                type="checkbox"
                name="terms_accepted"
                checked={formData.terms_accepted}
                onChange={handleChange}
                required
                disabled={loading}
              />
              <span>
                J'accepte les{' '}
                <a href="/terms" target="_blank" rel="noopener noreferrer">
                  termes d'utilisation
                </a>{' '}
                et je certifie que les informations fournies sont exactes
              </span>
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="btn-validate"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Envoi en cours...
              </>
            ) : (
              '📤 Soumettre ma demande'
            )}
          </button>

          {/* Progress indicator */}
          {loading && (
            <div style={{
              textAlign: 'center',
              fontSize: '13px',
              color: 'var(--gray-400)',
              marginTop: '-8px'
            }}>
              Veuillez patienter, l'envoi peut prendre quelques instants...
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default PreRegistrationForm;
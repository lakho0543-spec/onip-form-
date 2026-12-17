import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import './RegistrationForm.css';

const RegistrationForm = ({ onSuccess, onLogout, user }) => {
  // ============= STATE DECLARATIONS =============
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [showQRCode, setShowQRCode] = useState(false);
  const [qrData, setQrData] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formProgress, setFormProgress] = useState(0);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Administrative data from GeoJSON
  const [adminData, setAdminData] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [territoriesCache, setTerritoriesCache] = useState({});
  const [sectorsCache, setSectorsCache] = useState({});
  const [groupementsCache, setGroupementsCache] = useState({});
  const [villagesCache, setVillagesCache] = useState({});

  // ============= CONSTANTS =============
  const relationshipTypes = [
    'Oncle', 'Tante', 'Parrain', 'Grand-père', 'Grand-mère',
    'Frère', 'Sœur', 'Cousin', 'Cousine', 'Autre'
  ];

  const categories = [
    'Majeur', 'Élève', 'Enfant', 'Militaire', 'Policier',
    'Prisonnier', 'Congolais de l\'étranger', 'Déplacé interne',
    'Informations essentielles', 'PVZC', 'Réfugié', 'Étranger'
  ];

  const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const eyeColors = ['Marron', 'Noir', 'Bleu', 'Vert', 'Gris'];

  const educationLevels = [
    { value: 'certificat_p6', label: 'Certificat P6' },
    { value: 'diplome_d6', label: 'Diplôme D6' },
    { value: 'graduat', label: 'Graduat' },
    { value: 'licence', label: 'Licence' },
    { value: 'master', label: 'Master' },
    { value: 'doctorat', label: 'Doctorat' },
    { value: '', label: 'Non spécifié' }
  ];

  const documentTypes = [
    'Acte de naissance', 'Carte militaire', 'Carte policière',
    'Carte d\'identité', 'Carte d\'électeur', 'Passeport',
    'Carte de résidence', 'Certificat de nationalité',
    'Attestation demandeur d\'asile', 'TVC'
  ];

  // ============= INITIAL FORM DATA =============
  const getInitialFormData = () => ({
    identification_country: 'RDC',
    identification_province: '',
    identification_territory: '',
    identification_sector: '',
    identification_groupement: '',
    identification_village: '',
    identification_bureau: '',
    category: '',
    first_name: '',
    last_name: '',
    postnom: '',
    nationality: 'Congolaise',
    birth_place: '',
    birth_date: '',
    gender: '',
    height_cm: '',
    eye_color: '',
    blood_type: '',
    rhesus: '',
    phone1: '',
    phone2: '',
    email: '',
    bp: '',
    origin_country: 'RDC',
    origin_province: '',
    origin_territory: '',
    origin_sector: '',
    origin_groupement: '',
    origin_village: '',
    residence_country: 'RDC',
    residence_province: '',
    residence_territory: '',
    residence_sector: '',
    residence_groupement: '',
    residence_village: '',
    residence_address: '',
    domicile_country: 'RDC',
    domicile_province: '',
    domicile_territory: '',
    domicile_sector: '',
    domicile_groupement: '',
    domicile_village: '',
    domicile_address: '',
    marital_status: 'celibataire',
    children_count: 0,
    children: [],
    spouse_first_name: '',
    spouse_last_name: '',
    spouse_postnom: '',
    spouse_nationality: '',
    spouse_birth_place: '',
    spouse_birth_date: '',
    spouse_gender: '',
    spouse_nin: '',
    father_first_name: '',
    father_last_name: '',
    father_postnom: '',
    father_status: 'vivant',
    father_nationality: 'Congolaise',
    father_nin: '',
    father_birth_place: '',
    father_birth_date: '',
    father_province: '',
    father_territory: '',
    father_sector: '',
    father_groupement: '',
    father_village: '',
    father_address: '',
    mother_first_name: '',
    mother_last_name: '',
    mother_postnom: '',
    mother_status: 'vivante',
    mother_nationality: 'Congolaise',
    mother_nin: '',
    mother_birth_place: '',
    mother_birth_date: '',
    mother_province: '',
    mother_territory: '',
    mother_sector: '',
    mother_groupement: '',
    mother_village: '',
    mother_address: '',
    guardian_first_name: '',
    guardian_last_name: '',
    guardian_postnom: '',
    guardian_relationship: '',
    guardian_nationality: '',
    guardian_nin: '',
    guardian_address: '',
    guardian_gender: '',
    education_level: '',
    education_other: '',
    profession_code: '',
    profession_other: '',
    has_disability: false,
    disability_code: '',
    id_document_type: '',
    id_document_number: '',
    id_document_issue_date: '',
    id_document_expiry_date: '',
    id_document_nin: '',
    witness1_first_name: '',
    witness1_last_name: '',
    witness1_postnom: '',
    witness1_nin: '',
    witness2_first_name: '',
    witness2_last_name: '',
    witness2_postnom: '',
    witness2_nin: '',
    declaration_date: new Date().toISOString().split('T')[0],
    declaration_place: '',
  });

  const [formData, setFormData] = useState(getInitialFormData());

  // ============= EFFECTS =============

  // Auto-hide messages after 3 seconds
  useEffect(() => {
    if (error || success) {
      const timer = setTimeout(() => {
        setError('');
        setSuccess('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [error, success]);

  // Calculate form progress
  useEffect(() => {
    const totalFields = 45;
    const filledFields = Object.values(formData).filter(v =>
      v !== '' && v !== null && v !== false && !(Array.isArray(v) && v.length === 0)
    ).length;
    setFormProgress(Math.min(Math.round((filledFields / totalFields) * 100), 100));
  }, [formData]);

  // Auto-save to localStorage
  useEffect(() => {
    const saveTimer = setTimeout(() => {
      try {
        localStorage.setItem('onip_form_draft', JSON.stringify({
          formData,
          step,
          timestamp: Date.now()
        }));
      } catch (e) {
        // Ignore storage errors
      }
    }, 1000);

    return () => clearTimeout(saveTimer);
  }, [formData, step]);

  // Restore draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('onip_form_draft');
      if (saved) {
        const { formData: savedData, step: savedStep, timestamp } = JSON.parse(saved);
        if (Date.now() - timestamp < 24 * 60 * 60 * 1000) {
          setFormData(savedData);
          setStep(savedStep);
        }
      }
    } catch (e) {
      // Ignore
    }
  }, []);

  // Load GeoJSON data
  useEffect(() => {
    fetch('/data/entites_admin.json')
      .then(res => res.json())
      .then(data => {
        const features = data.features || [];
        setAdminData(features);
        const uniqueProvinces = [...new Set(features.map(f => f.properties?.PROVINCE).filter(Boolean))];
        setProvinces(uniqueProvinces.sort());

        const territories = {};
        const sectors = {};
        const groupements = {};
        const villages = {};

        features.forEach(f => {
          const province = f.properties?.PROVINCE;
          const territory = f.properties?.TERRITOIRE_VILLE;
          const sector = f.properties?.SECTEUR_CHEFFERIE_COMMNE;
          const groupement = f.properties?.GROUPEMENT_QUARTIER;
          const village = f.properties?.VILLAGE;

          if (province && territory) {
            if (!territories[province]) territories[province] = new Set();
            territories[province].add(territory);
          }
          if (territory && sector) {
            if (!sectors[territory]) sectors[territory] = new Set();
            sectors[territory].add(sector);
          }
          if (sector && groupement) {
            if (!groupements[sector]) groupements[sector] = new Set();
            groupements[sector].add(groupement);
          }
          if (groupement && village) {
            if (!villages[groupement]) villages[groupement] = new Set();
            villages[groupement].add(village);
          }
        });

        setTerritoriesCache(Object.fromEntries(Object.entries(territories).map(([k, v]) => [k, [...v].sort()])));
        setSectorsCache(Object.fromEntries(Object.entries(sectors).map(([k, v]) => [k, [...v].sort()])));
        setGroupementsCache(Object.fromEntries(Object.entries(groupements).map(([k, v]) => [k, [...v].sort()])));
        setVillagesCache(Object.fromEntries(Object.entries(villages).map(([k, v]) => [k, [...v].sort()])));
      })
      .catch(err => console.error('Error loading admin data:', err));
  }, []);

  // ============= HELPER FUNCTIONS =============

  const formatDate = (dateValue) => {
    if (!dateValue || dateValue === '') return null;
    return dateValue;
  };

  const resetForm = () => {
    setFormData(getInitialFormData());
    setStep(1);
    setShowSuccessModal(false);
    setShowQRCode(false);
    setFieldErrors({});
    setFormProgress(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ============= VALIDATION =============

  const validateStep = useCallback((stepToValidate) => {
    const errors = {};

    switch (stepToValidate) {
      case 1:
        if (!formData.category) errors.category = 'Veuillez sélectionner une catégorie';
        break;
      case 2:
        if (!formData.first_name) errors.first_name = 'Le prénom est requis';
        if (!formData.last_name) errors.last_name = 'Le nom est requis';
        if (!formData.nationality) errors.nationality = 'La nationalité est requise';
        if (!formData.birth_place) errors.birth_place = 'Le lieu de naissance est requis';
        if (!formData.birth_date) errors.birth_date = 'La date de naissance est requise';
        if (!formData.gender) errors.gender = 'Le sexe est requis';

        if (formData.birth_date) {
          const age = Math.floor((Date.now() - new Date(formData.birth_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
          if (age < 0) errors.birth_date = 'La date de naissance ne peut pas être dans le futur';
        }
        break;
      case 3:
        if (!formData.identification_province) errors.identification_province = 'La province d\'identification est requise';
        if (!formData.residence_province) errors.residence_province = 'La province de résidence est requise';
        break;
      case 4:
        if (formData.marital_status === 'marie') {
          if (!formData.spouse_first_name) errors.spouse_first_name = 'Le prénom du conjoint est requis';
          if (!formData.spouse_last_name) errors.spouse_last_name = 'Le nom du conjoint est requis';
        }
        break;
      case 5:
        if (formData.father_first_name || formData.father_last_name) {
          if (!formData.father_first_name) errors.father_first_name = 'Le prénom du père est requis';
          if (!formData.father_last_name) errors.father_last_name = 'Le nom du père est requis';
        }
        if (formData.mother_first_name || formData.mother_last_name) {
          if (!formData.mother_first_name) errors.mother_first_name = 'Le prénom de la mère est requis';
          if (!formData.mother_last_name) errors.mother_last_name = 'Le nom de la mère est requis';
        }
        break;
      case 6:
        if (formData.guardian_first_name || formData.guardian_last_name) {
          if (!formData.guardian_relationship) errors.guardian_relationship = 'La nature du lien est requise';
        }
        break;
      case 7:
        if (!document.getElementById('declaration-checkbox')?.checked) {
          errors.declaration = 'Vous devez accepter la déclaration';
        }
        if (!formData.declaration_place) errors.declaration_place = 'Le lieu de déclaration est requis';
        break;
      default:
        break;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  // ============= NAVIGATION =============

  const goToStep = (newStep) => {
    if (newStep > step) {
      if (!validateStep(step)) {
        setError('Veuillez corriger les erreurs avant de continuer');
        return;
      }
    }
    setStep(newStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextStep = () => goToStep(step + 1);
  const prevStep = () => goToStep(step - 1);

  // ============= HANDLERS =============

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'phone1' || name === 'phone2') {
      const numericValue = value.replace(/[^0-9]/g, '');
      setFormData(prev => ({ ...prev, [name]: numericValue }));
    } else {
      setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    }

    if (error) setError('');
  };

  const handleProvinceChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      [field.replace('province', 'territory')]: '',
      [field.replace('province', 'sector')]: '',
      [field.replace('province', 'groupement')]: '',
      [field.replace('province', 'village')]: ''
    }));
  };

  const handleTerritoryChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      [field.replace('territory', 'sector')]: '',
      [field.replace('territory', 'groupement')]: '',
      [field.replace('territory', 'village')]: ''
    }));
  };

  const handleSectorChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      [field.replace('sector', 'groupement')]: '',
      [field.replace('sector', 'village')]: ''
    }));
  };

  const handleGroupementChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
      [field.replace('groupement', 'village')]: ''
    }));
  };

  const handleChildChange = (index, field, value) => {
    const newChildren = [...formData.children];
    newChildren[index] = { ...newChildren[index], [field]: value };
    setFormData(prev => ({ ...prev, children: newChildren }));
  };

  const removeChild = (index) => {
    const newChildren = formData.children.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, children: newChildren }));
  };

  // ============= SUBMIT =============

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateStep(7)) {
      setError('Veuillez corriger les erreurs avant de soumettre');
      return;
    }

    setIsSubmitting(true);
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const regNumber = `ONIP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      setRegistrationNumber(regNumber);

      const qrJsonData = JSON.stringify({
        registration_number: regNumber,
        first_name: formData.first_name,
        last_name: formData.last_name,
        birth_date: formData.birth_date,
        category: formData.category,
        province: formData.identification_province
      });
      setQrData(qrJsonData);

      const dataToSubmit = {
        ...formData,
        registration_number: regNumber,
        children_count: formData.children_count === '' ? 0 : parseInt(formData.children_count) || 0,
        height_cm: formData.height_cm === '' ? null : parseInt(formData.height_cm) || null,
        birth_date: formatDate(formData.birth_date),
        spouse_birth_date: formatDate(formData.spouse_birth_date),
        father_birth_date: formatDate(formData.father_birth_date),
        mother_birth_date: formatDate(formData.mother_birth_date),
        id_document_issue_date: formatDate(formData.id_document_issue_date),
        id_document_expiry_date: formatDate(formData.id_document_expiry_date),
        declaration_date: formatDate(formData.declaration_date),
        education_level: formData.education_level === '' ? null : formData.education_level,
        children: formData.children.map(child => ({
          ...child,
          birth_date: formatDate(child.birth_date)
        })),
        submitted_at: new Date().toISOString(),
        user_id: user?.id
      };

      // Retry logic
      let retries = 3;
      let lastError = null;

      while (retries > 0) {
        try {
          const { data, error } = await supabase
            .from('applicants')
            .insert([dataToSubmit])
            .select();

          if (error) throw error;

          localStorage.removeItem('onip_form_draft');
          setSuccess(`Inscription réussie! Votre numéro: ${regNumber}`);
          setShowSuccessModal(true);
          break;
        } catch (err) {
          lastError = err;
          retries--;
          if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }

      if (retries === 0 && lastError) {
        throw lastError;
      }

    } catch (err) {
      setError(err.message || 'Une erreur est survenue lors de l\'enregistrement');
    } finally {
      setLoading(false);
      setIsSubmitting(false);
    }
  };

  // ============= LOGOUT =============

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      if (onLogout) onLogout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // ============= MODAL =============

  const closeModal = () => {
    setShowSuccessModal(false);
    setShowQRCode(false);
    resetForm();
  };

  // ============= RENDER LOCATION FIELDS =============

  const renderLocationFields = (prefix) => {
    const province = formData[`${prefix}_province`];
    const territory = formData[`${prefix}_territory`];
    const sector = formData[`${prefix}_sector`];
    const groupement = formData[`${prefix}_groupement`];

    const territoriesList = province ? territoriesCache[province] || [] : [];
    const sectorsList = territory ? sectorsCache[territory] || [] : [];
    const groupementsList = sector ? groupementsCache[sector] || [] : [];
    const villagesList = groupement ? villagesCache[groupement] || [] : [];

    return (
      <>
        <div className="form-row-two">
          <div className="form-group">
            <label>Province</label>
            <select
              name={`${prefix}_province`}
              value={formData[`${prefix}_province`]}
              onChange={(e) => handleProvinceChange(`${prefix}_province`, e.target.value)}
            >
              <option value="">Sélectionner</option>
              {provinces.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            {fieldErrors[`${prefix}_province`] && <div className="field-error">{fieldErrors[`${prefix}_province`]}</div>}
          </div>

          <div className="form-group">
            <label>Territoire/Ville</label>
            <select
              name={`${prefix}_territory`}
              value={formData[`${prefix}_territory`]}
              onChange={(e) => handleTerritoryChange(`${prefix}_territory`, e.target.value)}
              disabled={!province}
            >
              <option value="">Sélectionner</option>
              {territoriesList.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row-two">
          <div className="form-group">
            <label>Secteur/Chefferie/Commune</label>
            <select
              name={`${prefix}_sector`}
              value={formData[`${prefix}_sector`]}
              onChange={(e) => handleSectorChange(`${prefix}_sector`, e.target.value)}
              disabled={!territory}
            >
              <option value="">Sélectionner</option>
              {sectorsList.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label>Groupement/Quartier</label>
            <select
              name={`${prefix}_groupement`}
              value={formData[`${prefix}_groupement`]}
              onChange={(e) => handleGroupementChange(`${prefix}_groupement`, e.target.value)}
              disabled={!sector}
            >
              <option value="">Sélectionner</option>
              {groupementsList.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row-two">
          <div className="form-group">
            <label>Village</label>
            <select
              name={`${prefix}_village`}
              value={formData[`${prefix}_village`]}
              onChange={handleChange}
              disabled={!groupement}
            >
              <option value="">Sélectionner</option>
              {villagesList.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>

          {(prefix === 'residence' || prefix === 'domicile') && (
            <div className="form-group">
              <label>Adresse (N°/Avenue/Rue)</label>
              <input
                type="text"
                name={`${prefix}_address`}
                value={formData[`${prefix}_address`]}
                onChange={handleChange}
                placeholder="Ex: 12, Avenue de la Révolution"
              />
            </div>
          )}
        </div>
      </>
    );
  };

  // ============= STEP INDICATOR =============

  const StepIndicator = () => {
    const steps = [1, 2, 3, 4, 5, 6, 7];
    const stepLabels = ['Catégorie', 'Identité', 'Adresses', 'Famille', 'Parents', 'Tuteur', 'Validation'];

    return (
      <div className="step-indicator">
        {steps.map((s, index) => (
          <React.Fragment key={s}>
            <span
              className={`step-number ${step === s ? 'active' : ''} ${step > s ? 'completed' : ''}`}
              onClick={() => step > s && goToStep(s)}
              style={{ cursor: step > s ? 'pointer' : 'default' }}
              title={stepLabels[index]}
            >
              {step > s ? '✓' : s}
              <span className="step-label">{stepLabels[index]}</span>
            </span>
            {index < steps.length - 1 && <span className="step-dash">—</span>}
          </React.Fragment>
        ))}
      </div>
    );
  };

  // ============= MAIN RENDER =============

  return (
    <div className="registration-container">
      {/* ===== HEADER ===== */}
      <div className="registration-header">
        <div className="header-top">
          <img src="/onip-logo.png" alt="Logo ONIP - Office National d'Identification de la Population" className="header-logo" />
          <div className="header-text">
            <h1><span className="flag">🇨🇩</span> FICHE NATIONALE D'IDENTIFICATION</h1>
            <p className="subtitle">OFFICE NATIONAL D'IDENTIFICATION DE LA POPULATION <span>(ONIP)</span></p>
          </div>
          {user && (
            <button onClick={() => setShowLogoutConfirm(true)} className="logout-btn" title="Se déconnecter">
              <span>👤</span> {user.email?.split('@')[0] || 'Utilisateur'}
              <span className="logout-icon">🚪</span>
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="progress-container">
          <div className="progress-bar" style={{ width: `${formProgress}%` }}></div>
          <span className="progress-text">{formProgress}%</span>
        </div>

        <StepIndicator />
      </div>

      {/* ===== LOGOUT CONFIRMATION MODAL ===== */}
      {showLogoutConfirm && (
        <div className="success-modal-overlay">
          <div className="success-modal" style={{ maxWidth: '320px' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>⚠️</div>
            <h3 style={{ color: '#1E3A8A' }}>Déconnexion</h3>
            <p style={{ color: '#666', marginBottom: '20px' }}>
              Êtes-vous sûr de vouloir vous déconnecter ?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="btn-close-modal"
                style={{ padding: '10px 24px' }}
              >
                Annuler
              </button>
              <button
                onClick={handleLogout}
                className="btn-qr"
                style={{ padding: '10px 24px', background: '#DC2626' }}
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== FORM CONTENT ===== */}
      <div className="form-content">
        {error && (
          <div className="error-message-global">
            <span>⚠️</span> {error}
          </div>
        )}
        {success && !showSuccessModal && (
          <div className="success-message-global">
            <span>✅</span> {success}
          </div>
        )}

        {/* ===== SUCCESS MODAL ===== */}
        {showSuccessModal && (
          <div className="success-modal-overlay">
            <div className="success-modal">
              <div className="success-icon">✅</div>
              <h3>Inscription Réussie !</h3>
              <p className="file-number-label">Votre numéro du dossier est :</p>
              <div className="registration-number">
                <span>{registrationNumber}</span>
              </div>

              {!showQRCode ? (
                <div className="qr-question">
                  <button onClick={() => setShowQRCode(true)} className="btn-qr">
                    📱 Voir le code QR
                  </button>
                  <button onClick={closeModal} className="btn-close-modal">
                    Fermer
                  </button>
                </div>
              ) : (
                <div className="qr-container">
                  <QRCodeSVG value={qrData} size={150} />
                  <p className="qr-note">Scannez ce code pour accéder à vos informations</p>
                  <button onClick={closeModal} className="btn-close-modal">
                    Terminer
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===== FORM ===== */}
        <form onSubmit={handleSubmit}>
          {/* STEP 1: Catégorie */}
          {step === 1 && (
            <div className="form-section">
              <h2><span className="section-number">1</span> CATÉGORIE DU REQUÉRANT</h2>
              <div className="categories-grid">
                {categories.map(cat => (
                  <label key={cat} className={`category-option ${formData.category === cat ? 'selected' : ''}`}>
                    <input type="radio" name="category" value={cat} checked={formData.category === cat} onChange={handleChange} />
                    <span className="category-icon">
                      {cat === 'Majeur' && '👤'}
                      {cat === 'Élève' && '📚'}
                      {cat === 'Enfant' && '🧒'}
                      {cat === 'Militaire' && '🎖️'}
                      {cat === 'Policier' && '👮'}
                      {cat === 'Prisonnier' && '🔒'}
                      {cat === 'Congolais de l\'étranger' && '🌍'}
                      {cat === 'Déplacé interne' && '🏠'}
                      {cat === 'Informations essentielles' && '📋'}
                      {cat === 'PVZC' && '📄'}
                      {cat === 'Réfugié' && '🕊️'}
                      {cat === 'Étranger' && '🌐'}
                    </span>
                    <span>{cat}</span>
                  </label>
                ))}
              </div>
              {fieldErrors.category && <div className="field-error">⚠️ {fieldErrors.category}</div>}
              <div className="form-buttons">
                <div></div>
                <button type="button" className="btn-next" onClick={nextStep} disabled={!formData.category}>
                  Suivant →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Identité */}
          {step === 2 && (
            <div className="form-section">
              <h2><span className="section-number">2</span> IDENTITÉ DU REQUÉRANT</h2>
              <div className="form-row">
                <div className="form-group">
                  <label>Prénom <span className="required">*</span></label>
                  <input type="text" name="first_name" value={formData.first_name} onChange={handleChange} placeholder="Votre prénom" />
                  {fieldErrors.first_name && <div className="field-error">⚠️ {fieldErrors.first_name}</div>}
                </div>
                <div className="form-group">
                  <label>Nom <span className="required">*</span></label>
                  <input type="text" name="last_name" value={formData.last_name} onChange={handleChange} placeholder="Votre nom" />
                  {fieldErrors.last_name && <div className="field-error">⚠️ {fieldErrors.last_name}</div>}
                </div>
                <div className="form-group">
                  <label>Postnom</label>
                  <input type="text" name="postnom" value={formData.postnom} onChange={handleChange} placeholder="Votre postnom" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Nationalité <span className="required">*</span></label>
                  <input type="text" name="nationality" value={formData.nationality} onChange={handleChange} />
                  {fieldErrors.nationality && <div className="field-error">⚠️ {fieldErrors.nationality}</div>}
                </div>
                <div className="form-group">
                  <label>Lieu de naissance <span className="required">*</span></label>
                  <input type="text" name="birth_place" value={formData.birth_place} onChange={handleChange} placeholder="Ville/Pays" />
                  {fieldErrors.birth_place && <div className="field-error">⚠️ {fieldErrors.birth_place}</div>}
                </div>
                <div className="form-group">
                  <label>Date de naissance <span className="required">*</span></label>
                  <input type="date" name="birth_date" value={formData.birth_date} onChange={handleChange} />
                  {fieldErrors.birth_date && <div className="field-error">⚠️ {fieldErrors.birth_date}</div>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Sexe <span className="required">*</span></label>
                  <select name="gender" value={formData.gender} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                  {fieldErrors.gender && <div className="field-error">⚠️ {fieldErrors.gender}</div>}
                </div>
                <div className="form-group">
                  <label>Taille (cm)</label>
                  <input type="number" name="height_cm" value={formData.height_cm} onChange={handleChange} placeholder="Ex: 175" />
                </div>
                <div className="form-group">
                  <label>Couleur des yeux</label>
                  <select name="eye_color" value={formData.eye_color} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    {eyeColors.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Groupe sanguin</label>
                  <select name="blood_type" value={formData.blood_type} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    {bloodTypes.map(bt => <option key={bt} value={bt}>{bt}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Rhésus</label>
                  <select name="rhesus" value={formData.rhesus} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    <option value="+">Positif (+)</option>
                    <option value="-">Négatif (-)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>BP</label>
                  <input type="text" name="bp" value={formData.bp} onChange={handleChange} placeholder="Numéro BP" />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Téléphone 1</label>
                  <input type="tel" name="phone1" value={formData.phone1} onChange={handleChange} placeholder="Ex: 243812345678" />
                </div>
                <div className="form-group">
                  <label>Téléphone 2</label>
                  <input type="tel" name="phone2" value={formData.phone2} onChange={handleChange} placeholder="Ex: 243812345678" />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="exemple@email.com" />
                </div>
              </div>

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="button" className="btn-next" onClick={nextStep}>Suivant →</button>
              </div>
            </div>
          )}

          {/* STEP 3: Lieu d'identification + Adresses */}
          {step === 3 && (
            <div className="form-section">
              <h2><span className="section-number">3</span> LIEU D'IDENTIFICATION & ADRESSES</h2>

              <h3>📍 LIEU D'IDENTIFICATION</h3>
              {renderLocationFields('identification')}

              <div className="form-row">
                <div className="form-group">
                  <label>Bureau d'identité</label>
                  <input type="text" name="identification_bureau" value={formData.identification_bureau} onChange={handleChange} placeholder="Nom du bureau" />
                </div>
              </div>

              <h3>📍 ORIGINE DU REQUÉRANT</h3>
              {renderLocationFields('origin')}

              <h3>📍 ADRESSE DE RÉSIDENCE</h3>
              {renderLocationFields('residence')}

              <h3>📍 ADRESSE DE DOMICILE</h3>
              {renderLocationFields('domicile')}

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="button" className="btn-next" onClick={nextStep}>Suivant →</button>
              </div>
            </div>
          )}

          {/* STEP 4: Situation Familiale */}
          {step === 4 && (
            <div className="form-section">
              <h2><span className="section-number">4</span> SITUATION FAMILIALE</h2>

              <div className="form-row">
                <div className="form-group">
                  <label>Situation matrimoniale</label>
                  <select name="marital_status" value={formData.marital_status} onChange={handleChange}>
                    <option value="celibataire">Célibataire</option>
                    <option value="marie">Marié(e)</option>
                    <option value="divorce">Divorcé(e)</option>
                    <option value="veuf">Veuf/Veuve</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Nombre d'enfants</label>
                  <input type="number" name="children_count" value={formData.children_count} onChange={handleChange} min="0" max="20" />
                </div>
              </div>

              {formData.marital_status === 'marie' && (
                <>
                  <h3>💑 Conjoint(e)</h3>
                  <div className="form-row">
                    <div className="form-group"><label>Prénom</label><input type="text" name="spouse_first_name" value={formData.spouse_first_name} onChange={handleChange} /></div>
                    <div className="form-group"><label>Nom</label><input type="text" name="spouse_last_name" value={formData.spouse_last_name} onChange={handleChange} /></div>
                    <div className="form-group"><label>Postnom</label><input type="text" name="spouse_postnom" value={formData.spouse_postnom} onChange={handleChange} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Nationalité</label><input type="text" name="spouse_nationality" value={formData.spouse_nationality} onChange={handleChange} /></div>
                    <div className="form-group"><label>Lieu de naissance</label><input type="text" name="spouse_birth_place" value={formData.spouse_birth_place} onChange={handleChange} /></div>
                    <div className="form-group"><label>Date de naissance</label><input type="date" name="spouse_birth_date" value={formData.spouse_birth_date} onChange={handleChange} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Sexe</label>
                      <select name="spouse_gender" value={formData.spouse_gender} onChange={handleChange}>
                        <option value="">Sélectionner</option>
                        <option value="M">Masculin</option>
                        <option value="F">Féminin</option>
                      </select>
                    </div>
                    <div className="form-group"><label>NIN</label><input type="text" name="spouse_nin" value={formData.spouse_nin} onChange={handleChange} /></div>
                  </div>
                  {fieldErrors.spouse_first_name && <div className="field-error">⚠️ {fieldErrors.spouse_first_name}</div>}
                  {fieldErrors.spouse_last_name && <div className="field-error">⚠️ {fieldErrors.spouse_last_name}</div>}
                </>
              )}

              {parseInt(formData.children_count) > 0 && (
                <>
                  <h3>👶 Liste des enfants</h3>
                  {Array.from({ length: Math.min(parseInt(formData.children_count), 6) }).map((_, idx) => (
                    <div key={idx} className="children-list">
                      <div className="children-header">
                        <strong>Enfant {idx + 1}</strong>
                        <button type="button" className="remove-child" onClick={() => removeChild(idx)} title="Supprimer cet enfant">✕</button>
                      </div>
                      <div className="form-row">
                        <div className="form-group"><label>Prénom</label>
                          <input type="text" value={formData.children[idx]?.first_name || ''} onChange={(e) => handleChildChange(idx, 'first_name', e.target.value)} />
                        </div>
                        <div className="form-group"><label>Nom</label>
                          <input type="text" value={formData.children[idx]?.last_name || ''} onChange={(e) => handleChildChange(idx, 'last_name', e.target.value)} />
                        </div>
                        <div className="form-group"><label>Postnom</label>
                          <input type="text" value={formData.children[idx]?.postnom || ''} onChange={(e) => handleChildChange(idx, 'postnom', e.target.value)} />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group"><label>Lieu de naissance</label>
                          <input type="text" value={formData.children[idx]?.birth_place || ''} onChange={(e) => handleChildChange(idx, 'birth_place', e.target.value)} />
                        </div>
                        <div className="form-group"><label>Date de naissance</label>
                          <input type="date" value={formData.children[idx]?.birth_date || ''} onChange={(e) => handleChildChange(idx, 'birth_date', e.target.value)} />
                        </div>
                        <div className="form-group"><label>Sexe</label>
                          <select value={formData.children[idx]?.gender || ''} onChange={(e) => handleChildChange(idx, 'gender', e.target.value)}>
                            <option value="">Sélectionner</option>
                            <option value="M">Masculin</option>
                            <option value="F">Féminin</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                  {parseInt(formData.children_count) > 6 && (
                    <p style={{ color: '#F59E0B', fontSize: '13px', marginTop: '8px' }}>
                      ⚠️ Vous avez indiqué plus de 6 enfants. Seuls les 6 premiers sont affichés.
                    </p>
                  )}
                </>
              )}

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="button" className="btn-next" onClick={nextStep}>Suivant →</button>
              </div>
            </div>
          )}

          {/* STEP 5: Parents */}
          {step === 5 && (
            <div className="form-section">
              <h2><span className="section-number">5</span> IDENTITÉ DES PARENTS</h2>

              <h3>👨 Père</h3>
              <div className="form-row">
                <div className="form-group"><label>Prénom</label><input type="text" name="father_first_name" value={formData.father_first_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Nom</label><input type="text" name="father_last_name" value={formData.father_last_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Postnom</label><input type="text" name="father_postnom" value={formData.father_postnom} onChange={handleChange} /></div>
              </div>
              {fieldErrors.father_first_name && <div className="field-error">⚠️ {fieldErrors.father_first_name}</div>}
              {fieldErrors.father_last_name && <div className="field-error">⚠️ {fieldErrors.father_last_name}</div>}
              <div className="form-row">
                <div className="form-group"><label>Statut</label>
                  <select name="father_status" value={formData.father_status} onChange={handleChange}>
                    <option value="vivant">En vie</option>
                    <option value="decede">Décédé</option>
                  </select>
                </div>
                <div className="form-group"><label>Nationalité</label><input type="text" name="father_nationality" value={formData.father_nationality} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="father_nin" value={formData.father_nin} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Lieu de naissance</label><input type="text" name="father_birth_place" value={formData.father_birth_place} onChange={handleChange} /></div>
                <div className="form-group"><label>Date de naissance</label><input type="date" name="father_birth_date" value={formData.father_birth_date} onChange={handleChange} /></div>
              </div>

              <h3>👩 Mère</h3>
              <div className="form-row">
                <div className="form-group"><label>Prénom</label><input type="text" name="mother_first_name" value={formData.mother_first_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Nom</label><input type="text" name="mother_last_name" value={formData.mother_last_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Postnom</label><input type="text" name="mother_postnom" value={formData.mother_postnom} onChange={handleChange} /></div>
              </div>
              {fieldErrors.mother_first_name && <div className="field-error">⚠️ {fieldErrors.mother_first_name}</div>}
              {fieldErrors.mother_last_name && <div className="field-error">⚠️ {fieldErrors.mother_last_name}</div>}
              <div className="form-row">
                <div className="form-group"><label>Statut</label>
                  <select name="mother_status" value={formData.mother_status} onChange={handleChange}>
                    <option value="vivante">En vie</option>
                    <option value="decedee">Décédée</option>
                  </select>
                </div>
                <div className="form-group"><label>Nationalité</label><input type="text" name="mother_nationality" value={formData.mother_nationality} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="mother_nin" value={formData.mother_nin} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Lieu de naissance</label><input type="text" name="mother_birth_place" value={formData.mother_birth_place} onChange={handleChange} /></div>
                <div className="form-group"><label>Date de naissance</label><input type="date" name="mother_birth_date" value={formData.mother_birth_date} onChange={handleChange} /></div>
              </div>

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="button" className="btn-next" onClick={nextStep}>Suivant →</button>
              </div>
            </div>
          )}

          {/* STEP 6: Tuteur, Études, Profession, Handicap */}
          {step === 6 && (
            <div className="form-section">
              <h2><span className="section-number">6</span> TUTEUR, ÉTUDES, PROFESSION, HANDICAP</h2>

              <h3>🧑‍🏫 TUTEUR (si applicable)</h3>
              <div className="form-row">
                <div className="form-group"><label>Prénom</label><input type="text" name="guardian_first_name" value={formData.guardian_first_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Nom</label><input type="text" name="guardian_last_name" value={formData.guardian_last_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Postnom</label><input type="text" name="guardian_postnom" value={formData.guardian_postnom} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nature du lien</label>
                  <select name="guardian_relationship" value={formData.guardian_relationship} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    {relationshipTypes.map(rel => <option key={rel} value={rel}>{rel}</option>)}
                  </select>
                  {fieldErrors.guardian_relationship && <div className="field-error">⚠️ {fieldErrors.guardian_relationship}</div>}
                </div>
                <div className="form-group"><label>Nationalité</label><input type="text" name="guardian_nationality" value={formData.guardian_nationality} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="guardian_nin" value={formData.guardian_nin} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Adresse</label><input type="text" name="guardian_address" value={formData.guardian_address} onChange={handleChange} /></div>
                <div className="form-group"><label>Sexe</label>
                  <select name="guardian_gender" value={formData.guardian_gender} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>
              </div>

              <h3>🎓 NIVEAU D'ÉTUDES</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Niveau</label>
                  <select name="education_level" value={formData.education_level} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    {educationLevels.map(el => <option key={el.value} value={el.value}>{el.label}</option>)}
                  </select>
                </div>
              </div>

              <h3>💼 PROFESSION</h3>
              <div className="form-row">
                <div className="form-group"><label>Code profession</label><input type="text" name="profession_code" value={formData.profession_code} onChange={handleChange} placeholder="Ex: 001" /></div>
                <div className="form-group"><label>Autre précision</label><input type="text" name="profession_other" value={formData.profession_other} onChange={handleChange} /></div>
              </div>

              <h3>♿ HANDICAP</h3>
              <div className="form-group">
                <label className="italic-label"><em>Personne vivant avec handicap ?</em></label>
                <select name="has_disability" value={formData.has_disability} onChange={handleChange}>
                  <option value="">Sélectionner</option>
                  <option value={false}>Non</option>
                  <option value={true}>Oui</option>
                </select>
              </div>
              {formData.has_disability && (
                <div className="form-group">
                  <label>Code handicap</label>
                  <input type="text" name="disability_code" value={formData.disability_code} onChange={handleChange} placeholder="Code" />
                </div>
              )}

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="button" className="btn-next" onClick={nextStep}>Suivant →</button>
              </div>
            </div>
          )}

          {/* STEP 7: Document, Témoins, Signature */}
          {step === 7 && (
            <div className="form-section">
              <h2><span className="section-number">7</span> PIÈCE PRÉSENTÉE & SIGNATURE</h2>

              <h3>📄 PIÈCE PRÉSENTÉE</h3>
              <div className="form-row">
                <div className="form-group"><label>Type de pièce</label>
                  <select name="id_document_type" value={formData.id_document_type} onChange={handleChange}>
                    <option value="">Sélectionner</option>
                    {documentTypes.map(dt => <option key={dt} value={dt}>{dt}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Numéro</label><input type="text" name="id_document_number" value={formData.id_document_number} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Date de délivrance</label><input type="date" name="id_document_issue_date" value={formData.id_document_issue_date} onChange={handleChange} /></div>
                <div className="form-group"><label>Date d'expiration</label><input type="date" name="id_document_expiry_date" value={formData.id_document_expiry_date} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="id_document_nin" value={formData.id_document_nin} onChange={handleChange} /></div>
              </div>

              <h3>👥 TÉMOINS</h3>
              <div className="form-row">
                <div className="form-group"><label>Témoin 1 (Prénom)</label><input type="text" name="witness1_first_name" value={formData.witness1_first_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Nom</label><input type="text" name="witness1_last_name" value={formData.witness1_last_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Postnom</label><input type="text" name="witness1_postnom" value={formData.witness1_postnom} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="witness1_nin" value={formData.witness1_nin} onChange={handleChange} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Témoin 2 (Prénom)</label><input type="text" name="witness2_first_name" value={formData.witness2_first_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Nom</label><input type="text" name="witness2_last_name" value={formData.witness2_last_name} onChange={handleChange} /></div>
                <div className="form-group"><label>Postnom</label><input type="text" name="witness2_postnom" value={formData.witness2_postnom} onChange={handleChange} /></div>
                <div className="form-group"><label>NIN</label><input type="text" name="witness2_nin" value={formData.witness2_nin} onChange={handleChange} /></div>
              </div>

              <h3>✍️ DÉCLARATION</h3>
              <div className="form-group checkbox">
                <label>
                  <input id="declaration-checkbox" type="checkbox" required />
                  Je déclare sur l'honneur que toutes les informations fournies sont vraies et exactes.
                </label>
                {fieldErrors.declaration && <div className="field-error">⚠️ {fieldErrors.declaration}</div>}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Fait à <span className="required">*</span></label>
                  <input type="text" name="declaration_place" value={formData.declaration_place} onChange={handleChange} placeholder="Lieu" />
                  {fieldErrors.declaration_place && <div className="field-error">⚠️ {fieldErrors.declaration_place}</div>}
                </div>
                <div className="form-group">
                  <label>Le</label>
                  <input type="date" name="declaration_date" value={formData.declaration_date} onChange={handleChange} />
                </div>
              </div>

              <div className="form-buttons">
                <button type="button" className="btn-prev" onClick={prevStep}>← Précédent</button>
                <button type="submit" className="btn-submit" disabled={loading || isSubmitting}>
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Enregistrement...
                    </>
                  ) : (
                    '📝 Enregistrer'
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* ===== FOOTER ===== */}
      <div className="registration-footer">
        <p>© {new Date().getFullYear()} ONIP - Office National d'Identification de la Population - République Démocratique du Congo</p>
        <div className="footer-links">
          <a href="/privacy">Politique de confidentialité</a>
          <a href="/terms">Conditions d'utilisation</a>
          <a href="/contact">Contact</a>
        </div>
      </div>

      {/* ===== LOADING OVERLAY ===== */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p className="loading-text">Enregistrement en cours...</p>
          <p style={{ fontSize: '12px', color: 'var(--gray-400)', marginTop: '4px' }}>Veuillez patienter</p>
        </div>
      )}
    </div>
  );
};

export default RegistrationForm;
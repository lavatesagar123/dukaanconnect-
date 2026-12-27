import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAccessToken, registerOwner } from '../api/auth';
import { fetchPublicSubscriptionPlans } from '../api/subscriptions';
import './RegisterPage.css';

const SHOP_CATEGORIES = [
  { value: 'kirana_grocery', label: 'Kirana / Grocery' },
  { value: 'home_food', label: 'Home Food' },
  { value: 'fish_seller', label: 'Fish Seller' },
  { value: 'vegetable_seller', label: 'Vegetable Seller' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'meat_seller', label: 'Meat Seller' },
  { value: 'general_store', label: 'General Store' },
  { value: 'other', label: 'Other' },
];

const STEP_META = [
  { number: 1, shortLabel: 'Personal', heading: 'Personal Information' },
  { number: 2, shortLabel: 'Shop', heading: 'Shop Information' },
  { number: 3, shortLabel: 'Business', heading: 'Business Settings' },
];

const FIELD_STEP_MAP = {
  full_name: 1,
  mobile_number: 1,
  email: 1,
  password: 1,
  confirm_password: 1,
  shop_name: 2,
  shop_category: 2,
  shop_mobile_number: 2,
  shop_address: 2,
  city: 2,
  pin_code: 2,
  shop_logo: 2,
  upi_id: 3,
  gst_number: 3,
  delivery_available: 3,
  pickup_available: 3,
  confirm_details: 3,
};

const FIELD_ORDER = Object.keys(FIELD_STEP_MAP);
const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_LOGO_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function cleanIndianMobileInput(rawValue) {
  let digits = rawValue.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

function isValidIndianMobile(value) {
  return /^[6-9]\d{9}$/.test(value);
}

function isValidLogoFile(file) {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_LOGO_EXTS.some((ext) =>
    lowerName.endsWith(ext)
  );
  const hasAllowedMime = !file.type || ALLOWED_LOGO_TYPES.includes(file.type);
  if (lowerName.endsWith('.svg') || file.type === 'image/svg+xml') {
    return 'SVG files are not allowed. Upload JPG, PNG, or WEBP.';
  }
  if (!hasAllowedExt || !hasAllowedMime) {
    return 'Only JPG, JPEG, PNG, and WEBP images are allowed.';
  }
  if (file.size > MAX_LOGO_BYTES) {
    return 'Logo image must be 2 MB or smaller.';
  }
  return '';
}

function BrandBagIcon() {
  return (
    <svg
      className="register-brand-svg"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 15C16 10.029 19.582 6 24 6C28.418 6 32 10.029 32 15"
        stroke="#079B43"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <rect x="6" y="14" width="36" height="28" rx="7" fill="url(#regBagGrad)" />
      <path
        d="M15 21H18.2L20.7 31.2H31.8L34.2 23.5H19.4"
        stroke="#FFFFFF"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="35.6" r="2.1" fill="#FFFFFF" />
      <circle cx="30.5" cy="35.6" r="2.1" fill="#FFFFFF" />
      <defs>
        <linearGradient
          id="regBagGrad"
          x1="6"
          y1="14"
          x2="42"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#14B856" />
          <stop offset="1" stopColor="#058E3C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4.5 10.5L8 14L15.5 6.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg className="register-eye-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M2.5 12C4.6 7.8 8 5.8 12 5.8C16 5.8 19.4 7.8 21.5 12C19.4 16.2 16 18.2 12 18.2C8 18.2 4.6 16.2 2.5 12Z"
          stroke="currentColor"
          strokeWidth="1.9"
        />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      </svg>
    );
  }
  return (
    <svg className="register-eye-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12C4.6 7.8 8 5.8 12 5.8C16 5.8 19.4 7.8 21.5 12C19.4 16.2 16 18.2 12 18.2C8 18.2 4.6 16.2 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M4 4L20 20"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg className="register-upload-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 16V4M12 4L7.5 8.5M12 4L16.5 8.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 15.5V18C4 19.1 4.9 20 6 20H18C19.1 20 20 19.1 20 18V15.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RegisterPage() {
  const navigate = useNavigate();
  const logoInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    full_name: '',
    mobile_number: '',
    email: '',
    password: '',
    confirm_password: '',
    shop_name: '',
    shop_category: '',
    shop_mobile_number: '',
    same_as_personal_mobile: false,
    shop_address: '',
    city: '',
    pin_code: '',
    upi_id: '',
    gst_number: '',
    delivery_available: false,
    pickup_available: true,
    confirm_details: false,
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [subscriptionsEnabled, setSubscriptionsEnabled] = useState(false);
  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (getAccessToken()) {
      navigate('/dashboard', { replace: true });
      return;
    }
    fetchPublicSubscriptionPlans()
      .then((d) => {
        const enabled = Boolean(d.subscriptions_enabled);
        setSubscriptionsEnabled(enabled);
        if (enabled && Array.isArray(d.plans) && d.plans.length > 0) {
          setPlans(d.plans);
          const freePlan = d.plans.find((p) => Number(p.monthly_price) === 0);
          setSelectedPlanId((freePlan || d.plans[0]).id);
        }
      })
      .catch(() => {
        setSubscriptionsEnabled(false);
      });
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  function clearFieldError(name) {
    if (formError) {
      setFormError('');
    }
    setFieldErrors((prev) => {
      if (!prev[name]) {
        return prev;
      }
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function focusField(fieldName) {
    setTimeout(() => {
      const el = document.getElementById(`reg-${fieldName}`);
      if (el && typeof el.focus === 'function') {
        el.focus();
      }
    }, 0);
  }

  function updateField(name, value) {
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'mobile_number' && prev.same_as_personal_mobile) {
        next.shop_mobile_number = value;
      }
      return next;
    });
    clearFieldError(name);
    if (name === 'mobile_number' && formData.same_as_personal_mobile) {
      clearFieldError('shop_mobile_number');
    }
  }

  function handleSameMobileToggle(checked) {
    setFormData((prev) => ({
      ...prev,
      same_as_personal_mobile: checked,
      shop_mobile_number: checked ? prev.mobile_number : prev.shop_mobile_number,
    }));
    clearFieldError('shop_mobile_number');
  }

  function handleLogoChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    const validationError = isValidLogoFile(file);
    if (validationError) {
      setFieldErrors((prev) => ({ ...prev, shop_logo: validationError }));
      event.target.value = '';
      return;
    }

    if (logoPreview) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    clearFieldError('shop_logo');
  }

  function handleRemoveLogo() {
    if (logoPreview) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(null);
    setLogoPreview('');
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
    clearFieldError('shop_logo');
  }

  function validateStep(step) {
    const errors = {};

    if (step === 1) {
      if (formData.full_name.trim().length < 3) {
        errors.full_name = 'Full name must be at least 3 characters.';
      }
      if (!isValidIndianMobile(formData.mobile_number)) {
        errors.mobile_number =
          'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
      }
      const trimmedEmail = formData.email.trim();
      if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
        errors.email = 'Enter a valid email address.';
      }
      if (formData.password.length < 8) {
        errors.password = 'Password must be at least 8 characters.';
      }
      if (!formData.confirm_password) {
        errors.confirm_password = 'Please confirm your password.';
      } else if (formData.password !== formData.confirm_password) {
        errors.confirm_password = 'Passwords do not match.';
      }
    }

    if (step === 2) {
      if (formData.shop_name.trim().length < 3) {
        errors.shop_name = 'Shop name must be at least 3 characters.';
      }
      if (!formData.shop_category) {
        errors.shop_category = 'Please choose a shop category.';
      }
      if (!isValidIndianMobile(formData.shop_mobile_number)) {
        errors.shop_mobile_number =
          'Enter a valid 10-digit shop mobile number starting with 6, 7, 8, or 9.';
      }
      const addrLen = formData.shop_address.trim().length;
      if (addrLen < 5) {
        errors.shop_address = 'Shop address must be at least 5 characters.';
      } else if (addrLen > 500) {
        errors.shop_address = 'Shop address cannot exceed 500 characters.';
      }
      const cityLen = formData.city.trim().length;
      if (cityLen < 2) {
        errors.city = 'City must be at least 2 characters.';
      } else if (cityLen > 100) {
        errors.city = 'City cannot exceed 100 characters.';
      }
      if (!/^[1-9]\d{5}$/.test(formData.pin_code)) {
        errors.pin_code =
          'PIN code must be exactly 6 digits and cannot start with 0.';
      }
      if (logoFile) {
        const logoErr = isValidLogoFile(logoFile);
        if (logoErr) {
          errors.shop_logo = logoErr;
        }
      }
    }

    if (step === 3) {
      const trimmedUpi = formData.upi_id.trim();
      if (trimmedUpi && !trimmedUpi.includes('@')) {
        errors.upi_id = 'Enter a valid UPI ID containing @ (e.g. yourname@bank).';
      }
      const trimmedGst = formData.gst_number.trim().toUpperCase();
      if (trimmedGst && !GST_REGEX.test(trimmedGst)) {
        errors.gst_number = 'Enter a valid 15-character GST number.';
      }
      if (!formData.delivery_available && !formData.pickup_available) {
        errors.delivery_available =
          'Select Yes for Delivery or Pickup (at least one is required).';
      }
      if (!formData.confirm_details) {
        errors.confirm_details =
          'Please confirm that these details are correct.';
      }
    }

    return errors;
  }

  function handleContinue() {
    setFormError('');
    const errors = validateStep(currentStep);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstKey = Object.keys(errors)[0];
      focusField(firstKey);
      return;
    }
    setFieldErrors({});
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  }

  function handleBack() {
    setFormError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  }

  function handleStepClick(stepNumber) {
    if (isSubmitting) {
      return;
    }
    if (stepNumber < currentStep) {
      setFormError('');
      setCurrentStep(stepNumber);
    }
  }

  function handleFormKeyDown(event) {
    if (event.key === 'Enter' && currentStep < 3) {
      if (event.target.tagName !== 'TEXTAREA' && event.target.tagName !== 'BUTTON') {
        event.preventDefault();
        handleContinue();
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (currentStep < 3) {
      handleContinue();
      return;
    }

    setFormError('');
    const errors = validateStep(3);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusField(Object.keys(errors)[0]);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append('full_name', formData.full_name.trim());
      payload.append('mobile_number', formData.mobile_number);
      payload.append('email', formData.email.trim().toLowerCase());
      payload.append('password', formData.password);
      payload.append('confirm_password', formData.confirm_password);
      payload.append('shop_name', formData.shop_name.trim());
      payload.append('shop_category', formData.shop_category);
      payload.append('shop_mobile_number', formData.shop_mobile_number);
      payload.append('shop_address', formData.shop_address.trim());
      payload.append('city', formData.city.trim());
      payload.append('pin_code', formData.pin_code);
      if (logoFile) {
        payload.append('shop_logo', logoFile);
      }
      payload.append('upi_id', formData.upi_id.trim());
      payload.append('delivery_available', String(formData.delivery_available));
      payload.append('pickup_available', String(formData.pickup_available));
      payload.append('gst_number', formData.gst_number.trim().toUpperCase());
      if (subscriptionsEnabled && selectedPlanId) {
        payload.append('plan_id', String(selectedPlanId));
        payload.append('billing_cycle', billingCycle);
      }

      await registerOwner(payload);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error.response && error.response.status === 400 && error.response.data) {
        const data = error.response.data;
        const mappedErrors = {};
        Object.keys(data).forEach((key) => {
          const val = data[key];
          mappedErrors[key] = Array.isArray(val) ? val.join(' ') : String(val);
        });

        const nonField = mappedErrors.non_field_errors || mappedErrors.detail;
        if (nonField) {
          setFormError(nonField);
          delete mappedErrors.non_field_errors;
          delete mappedErrors.detail;
        }

        setFieldErrors(mappedErrors);

        const firstErrorField = FIELD_ORDER.find((field) => mappedErrors[field]);
        if (firstErrorField) {
          const targetStep = FIELD_STEP_MAP[firstErrorField] || 1;
          setCurrentStep(targetStep);
          focusField(firstErrorField);
        }
      } else {
        setFormError(
          'Registration service is not ready or server is off. Please try again later.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const categoryLabel =
    SHOP_CATEGORIES.find((cat) => cat.value === formData.shop_category)?.label ||
    '-';

  return (
    <div className="register-page">
      {/* Left Hero Panel */}
      <aside className="register-hero" aria-label="Registration benefits">
        <div className="register-hero-inner">
          <div className="register-logo">
            <BrandBagIcon />
            <span className="register-logo-text">
              <span className="register-logo-dukaan">Dukaan</span>
              <span className="register-logo-connect">Connect</span>
            </span>
          </div>

          <div className="register-hero-body">
            <h1 className="register-hero-title">Start Selling Online</h1>
            <p className="register-hero-subtext">
              Create your shop account in 3 simple steps and start taking orders
              on WhatsApp.
            </p>

            <ul className="register-benefits">
              <li className="register-benefit-item">
                <span className="register-benefit-icon">
                  <CheckIcon className="register-check-svg" />
                </span>
                <span>Get your own shop link</span>
              </li>
              <li className="register-benefit-item">
                <span className="register-benefit-icon">
                  <CheckIcon className="register-check-svg" />
                </span>
                <span>Orders directly on your mobile</span>
              </li>
              <li className="register-benefit-item">
                <span className="register-benefit-icon">
                  <CheckIcon className="register-check-svg" />
                </span>
                <span>Manage delivery and pickup easily</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="register-main">
        <div className="register-topbar">
          <p className="register-tagline">Order &bull; Pay &bull; Grow</p>
        </div>

        <section className="register-card" aria-labelledby="register-step-heading">
          {/* Progress indicator */}
          <nav className="register-stepper" aria-label="Registration steps">
            {STEP_META.map((step, index) => {
              const isCompleted = step.number < currentStep;
              const isCurrent = step.number === currentStep;
              return (
                <div key={step.number} className="register-step-group">
                  <button
                    type="button"
                    className={`register-step-btn${
                      isCompleted ? ' register-step-completed' : ''
                    }${isCurrent ? ' register-step-current' : ''}`}
                    onClick={() => handleStepClick(step.number)}
                    disabled={!isCompleted || isSubmitting}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="register-step-circle">
                      {isCompleted ? (
                        <CheckIcon className="register-step-check" />
                      ) : (
                        step.number
                      )}
                    </span>
                    <span className="register-step-label">{step.shortLabel}</span>
                  </button>
                  {index < STEP_META.length - 1 && (
                    <span
                      className={`register-step-line${
                        step.number < currentStep ? ' register-step-line-done' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </nav>

          <p className="register-step-count">Step {currentStep} of 3</p>
          <h2 id="register-step-heading" className="register-step-heading">
            {STEP_META[currentStep - 1].heading}
          </h2>

          {formError && (
            <div className="register-alert" role="alert">
              {formError}
            </div>
          )}

          <form
            className="register-form"
            onSubmit={handleSubmit}
            onKeyDown={handleFormKeyDown}
            noValidate
          >
            {/* STEP 1: Personal Information */}
            {currentStep === 1 && (
              <div className="register-step-fields">
                <div className="register-grid-2">
                  <div className="register-field">
                    <label htmlFor="reg-full_name" className="register-label">
                      Full Name <span className="register-req">*</span>
                    </label>
                    <input
                      id="reg-full_name"
                      name="full_name"
                      type="text"
                      className={`register-input${
                        fieldErrors.full_name ? ' register-input-error' : ''
                      }`}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      value={formData.full_name}
                      onChange={(e) => updateField('full_name', e.target.value)}
                    />
                    {fieldErrors.full_name && (
                      <p className="register-field-error">
                        {fieldErrors.full_name}
                      </p>
                    )}
                  </div>

                  <div className="register-field">
                    <label htmlFor="reg-mobile_number" className="register-label">
                      Mobile Number <span className="register-req">*</span>
                    </label>
                    <input
                      id="reg-mobile_number"
                      name="mobile_number"
                      type="tel"
                      inputMode="numeric"
                      maxLength={14}
                      className={`register-input${
                        fieldErrors.mobile_number ? ' register-input-error' : ''
                      }`}
                      placeholder="Enter 10-digit mobile number"
                      autoComplete="tel"
                      value={formData.mobile_number}
                      onChange={(e) =>
                        updateField(
                          'mobile_number',
                          cleanIndianMobileInput(e.target.value)
                        )
                      }
                    />
                    {fieldErrors.mobile_number && (
                      <p className="register-field-error">
                        {fieldErrors.mobile_number}
                      </p>
                    )}
                  </div>
                </div>

                <div className="register-field">
                  <label htmlFor="reg-email" className="register-label">
                    Email Address <span className="register-opt">(Optional)</span>
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    className={`register-input${
                      fieldErrors.email ? ' register-input-error' : ''
                    }`}
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => updateField('email', e.target.value)}
                  />
                  {fieldErrors.email && (
                    <p className="register-field-error">{fieldErrors.email}</p>
                  )}
                </div>

                <div className="register-grid-2">
                  <div className="register-field">
                    <label htmlFor="reg-password" className="register-label">
                      Password <span className="register-req">*</span>
                    </label>
                    <div className="register-pw-wrap">
                      <input
                        id="reg-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        className={`register-input register-input-pw${
                          fieldErrors.password ? ' register-input-error' : ''
                        }`}
                        placeholder="Create password"
                        autoComplete="new-password"
                        value={formData.password}
                        onChange={(e) => updateField('password', e.target.value)}
                      />
                      <button
                        type="button"
                        className="register-eye-btn"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                      >
                        <EyeIcon visible={showPassword} />
                      </button>
                    </div>
                    <p className="register-hint">Minimum 8 characters.</p>
                    {fieldErrors.password && (
                      <p className="register-field-error">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <div className="register-field">
                    <label
                      htmlFor="reg-confirm_password"
                      className="register-label"
                    >
                      Confirm Password <span className="register-req">*</span>
                    </label>
                    <div className="register-pw-wrap">
                      <input
                        id="reg-confirm_password"
                        name="confirm_password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        className={`register-input register-input-pw${
                          fieldErrors.confirm_password
                            ? ' register-input-error'
                            : ''
                        }`}
                        placeholder="Confirm password"
                        autoComplete="new-password"
                        value={formData.confirm_password}
                        onChange={(e) =>
                          updateField('confirm_password', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="register-eye-btn"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                      >
                        <EyeIcon visible={showConfirmPassword} />
                      </button>
                    </div>
                    {fieldErrors.confirm_password && (
                      <p className="register-field-error">
                        {fieldErrors.confirm_password}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Shop Information */}
            {currentStep === 2 && (
              <div className="register-step-fields">
                <div className="register-grid-2">
                  <div className="register-field">
                    <label htmlFor="reg-shop_name" className="register-label">
                      Shop Name <span className="register-req">*</span>
                    </label>
                    <input
                      id="reg-shop_name"
                      name="shop_name"
                      type="text"
                      className={`register-input${
                        fieldErrors.shop_name ? ' register-input-error' : ''
                      }`}
                      placeholder="Your shop name"
                      autoComplete="organization"
                      value={formData.shop_name}
                      onChange={(e) => updateField('shop_name', e.target.value)}
                    />
                    {fieldErrors.shop_name && (
                      <p className="register-field-error">
                        {fieldErrors.shop_name}
                      </p>
                    )}
                  </div>

                  <div className="register-field">
                    <label
                      htmlFor="reg-shop_category"
                      className="register-label"
                    >
                      Shop Category <span className="register-req">*</span>
                    </label>
                    <select
                      id="reg-shop_category"
                      name="shop_category"
                      className={`register-input register-select${
                        fieldErrors.shop_category ? ' register-input-error' : ''
                      }`}
                      value={formData.shop_category}
                      onChange={(e) =>
                        updateField('shop_category', e.target.value)
                      }
                    >
                      <option value="">Choose shop category</option>
                      {SHOP_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.shop_category && (
                      <p className="register-field-error">
                        {fieldErrors.shop_category}
                      </p>
                    )}
                  </div>
                </div>

                <div className="register-field">
                  <label
                    htmlFor="reg-shop_mobile_number"
                    className="register-label"
                  >
                    Shop Mobile Number <span className="register-req">*</span>
                  </label>
                  <input
                    id="reg-shop_mobile_number"
                    name="shop_mobile_number"
                    type="tel"
                    inputMode="numeric"
                    maxLength={14}
                    disabled={formData.same_as_personal_mobile}
                    className={`register-input${
                      fieldErrors.shop_mobile_number
                        ? ' register-input-error'
                        : ''
                    }`}
                    placeholder="Enter shop mobile number"
                    value={formData.shop_mobile_number}
                    onChange={(e) =>
                      updateField(
                        'shop_mobile_number',
                        cleanIndianMobileInput(e.target.value)
                      )
                    }
                  />
                  <label
                    className="register-checkbox-row"
                    htmlFor="reg-same-mobile"
                  >
                    <input
                      id="reg-same-mobile"
                      type="checkbox"
                      className="register-checkbox"
                      checked={formData.same_as_personal_mobile}
                      onChange={(e) => handleSameMobileToggle(e.target.checked)}
                    />
                    <span>Shop mobile number is same as my mobile number.</span>
                  </label>
                  {fieldErrors.shop_mobile_number && (
                    <p className="register-field-error">
                      {fieldErrors.shop_mobile_number}
                    </p>
                  )}
                </div>

                <div className="register-field">
                  <label htmlFor="reg-shop_address" className="register-label">
                    Shop Address <span className="register-req">*</span>
                  </label>
                  <textarea
                    id="reg-shop_address"
                    name="shop_address"
                    rows={2}
                    className={`register-input register-textarea${
                      fieldErrors.shop_address ? ' register-input-error' : ''
                    }`}
                    placeholder="Shop address, area, landmark"
                    value={formData.shop_address}
                    onChange={(e) => updateField('shop_address', e.target.value)}
                  />
                  {fieldErrors.shop_address && (
                    <p className="register-field-error">
                      {fieldErrors.shop_address}
                    </p>
                  )}
                </div>

                <div className="register-grid-2">
                  <div className="register-field">
                    <label htmlFor="reg-city" className="register-label">
                      City <span className="register-req">*</span>
                    </label>
                    <input
                      id="reg-city"
                      name="city"
                      type="text"
                      className={`register-input${
                        fieldErrors.city ? ' register-input-error' : ''
                      }`}
                      placeholder="Enter city"
                      value={formData.city}
                      onChange={(e) => updateField('city', e.target.value)}
                    />
                    {fieldErrors.city && (
                      <p className="register-field-error">{fieldErrors.city}</p>
                    )}
                  </div>

                  <div className="register-field">
                    <label htmlFor="reg-pin_code" className="register-label">
                      PIN Code <span className="register-req">*</span>
                    </label>
                    <input
                      id="reg-pin_code"
                      name="pin_code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      className={`register-input${
                        fieldErrors.pin_code ? ' register-input-error' : ''
                      }`}
                      placeholder="6-digit PIN code"
                      value={formData.pin_code}
                      onChange={(e) =>
                        updateField(
                          'pin_code',
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
                    />
                    {fieldErrors.pin_code && (
                      <p className="register-field-error">
                        {fieldErrors.pin_code}
                      </p>
                    )}
                  </div>
                </div>

                <div className="register-field">
                  <label htmlFor="reg-shop_logo" className="register-label">
                    Shop Logo <span className="register-opt">(Optional)</span>
                  </label>
                  <input
                    ref={logoInputRef}
                    id="reg-shop_logo"
                    name="shop_logo"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    className="register-file-hidden"
                    onChange={handleLogoChange}
                  />

                  {!logoFile ? (
                    <button
                      type="button"
                      className={`register-upload-box${
                        fieldErrors.shop_logo ? ' register-upload-error' : ''
                      }`}
                      onClick={() =>
                        logoInputRef.current && logoInputRef.current.click()
                      }
                    >
                      <UploadIcon />
                      <span className="register-upload-title">
                        Upload shop logo
                      </span>
                      <span className="register-upload-hint">
                        JPG, PNG, or WEBP, maximum 2 MB.
                      </span>
                    </button>
                  ) : (
                    <div className="register-logo-preview-card">
                      <img
                        src={logoPreview}
                        alt="Shop logo preview"
                        className="register-logo-preview-img"
                      />
                      <div className="register-logo-meta">
                        <p className="register-logo-name">{logoFile.name}</p>
                        <div className="register-logo-actions">
                          <button
                            type="button"
                            className="register-small-btn"
                            onClick={() =>
                              logoInputRef.current &&
                              logoInputRef.current.click()
                            }
                          >
                            Change
                          </button>
                          <button
                            type="button"
                            className="register-small-btn register-small-danger"
                            onClick={handleRemoveLogo}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {fieldErrors.shop_logo && (
                    <p className="register-field-error">
                      {fieldErrors.shop_logo}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: Business Settings */}
            {currentStep === 3 && (
              <div className="register-step-fields">
                <div className="register-grid-2">
                  <div className="register-field">
                    <label htmlFor="reg-upi_id" className="register-label">
                      UPI ID <span className="register-opt">(Optional)</span>
                    </label>
                    <input
                      id="reg-upi_id"
                      name="upi_id"
                      type="text"
                      className={`register-input${
                        fieldErrors.upi_id ? ' register-input-error' : ''
                      }`}
                      placeholder="yourname@bank"
                      value={formData.upi_id}
                      onChange={(e) => updateField('upi_id', e.target.value)}
                    />
                    {fieldErrors.upi_id && (
                      <p className="register-field-error">
                        {fieldErrors.upi_id}
                      </p>
                    )}
                  </div>

                  <div className="register-field">
                    <label htmlFor="reg-gst_number" className="register-label">
                      GST Number <span className="register-opt">(Optional)</span>
                    </label>
                    <input
                      id="reg-gst_number"
                      name="gst_number"
                      type="text"
                      maxLength={15}
                      className={`register-input${
                        fieldErrors.gst_number ? ' register-input-error' : ''
                      }`}
                      placeholder="Enter GST number"
                      value={formData.gst_number}
                      onChange={(e) =>
                        updateField('gst_number', e.target.value.toUpperCase())
                      }
                    />
                    {fieldErrors.gst_number && (
                      <p className="register-field-error">
                        {fieldErrors.gst_number}
                      </p>
                    )}
                  </div>
                </div>

                <div className="register-grid-2">
                  <div className="register-toggle-card">
                    <p className="register-label">
                      Delivery Available <span className="register-req">*</span>
                    </p>
                    <div className="register-yesno">
                      <button
                        type="button"
                        className={`register-yesno-btn${
                          formData.delivery_available
                            ? ' register-yesno-active'
                            : ''
                        }`}
                        onClick={() => {
                          updateField('delivery_available', true);
                          clearFieldError('pickup_available');
                        }}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        className={`register-yesno-btn${
                          !formData.delivery_available
                            ? ' register-yesno-active'
                            : ''
                        }`}
                        onClick={() => updateField('delivery_available', false)}
                      >
                        No
                      </button>
                    </div>
                  </div>

                  <div className="register-toggle-card">
                    <p className="register-label">
                      Pickup Available <span className="register-req">*</span>
                    </p>
                    <div className="register-yesno">
                      <button
                        type="button"
                        className={`register-yesno-btn${
                          formData.pickup_available
                            ? ' register-yesno-active'
                            : ''
                        }`}
                        onClick={() => {
                          updateField('pickup_available', true);
                          clearFieldError('delivery_available');
                        }}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        className={`register-yesno-btn${
                          !formData.pickup_available
                            ? ' register-yesno-active'
                            : ''
                        }`}
                        onClick={() => updateField('pickup_available', false)}
                      >
                        No
                      </button>
                    </div>
                  </div>
                </div>
                {(fieldErrors.delivery_available ||
                  fieldErrors.pickup_available) && (
                  <p className="register-field-error">
                    {fieldErrors.delivery_available ||
                      fieldErrors.pickup_available}
                  </p>
                )}

                {subscriptionsEnabled && plans.length > 0 && (
                  <div className="register-review-box" style={{ marginBottom: 14 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <h3 className="register-review-title" style={{ margin: 0 }}>
                        Choose Subscription Plan
                      </h3>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => setBillingCycle('monthly')}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            border: '1px solid #0f6b43',
                            background: billingCycle === 'monthly' ? '#0f6b43' : '#fff',
                            color: billingCycle === 'monthly' ? '#fff' : '#0f6b43',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Monthly
                        </button>
                        <button
                          type="button"
                          onClick={() => setBillingCycle('yearly')}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            border: '1px solid #0f6b43',
                            background: billingCycle === 'yearly' ? '#0f6b43' : '#fff',
                            color: billingCycle === 'yearly' ? '#fff' : '#0f6b43',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Yearly
                        </button>
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {plans.map((plan) => {
                        const isSelected = selectedPlanId === plan.id;
                        const price =
                          billingCycle === 'yearly'
                            ? Number(plan.yearly_price || plan.monthly_price * 12)
                            : Number(plan.monthly_price);
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => setSelectedPlanId(plan.id)}
                            style={{
                              textAlign: 'left',
                              padding: 12,
                              borderRadius: 10,
                              border: isSelected
                                ? '2px solid #0f6b43'
                                : '1px solid #d5e2da',
                              background: isSelected ? '#eefaf2' : '#fff',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#15241c' }}>
                              {plan.name}
                            </div>
                            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f6b43', margin: '4px 0' }}>
                              {price === 0
                                ? 'Free'
                                : `₹${price.toLocaleString('en-IN')}/${billingCycle === 'yearly' ? 'yr' : 'mo'}`}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#586a5f' }}>
                              {plan.max_products === null
                                ? 'Unlimited products'
                                : `Up to ${plan.max_products} products`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <p style={{ margin: '8px 0 0', fontSize: '0.76rem', color: '#66766c' }}>
                      Free plan activates immediately. Paid plans stay Pending Payment until verified.
                    </p>
                  </div>
                )}

                <div className="register-review-box">
                  <h3 className="register-review-title">Review Summary</h3>
                  <dl className="register-review-grid">
                    <div>
                      <dt>Owner name</dt>
                      <dd>{formData.full_name || '-'}</dd>
                    </div>
                    <div>
                      <dt>Shop name</dt>
                      <dd>{formData.shop_name || '-'}</dd>
                    </div>
                    <div>
                      <dt>Category</dt>
                      <dd>{categoryLabel}</dd>
                    </div>
                    <div>
                      <dt>Shop mobile</dt>
                      <dd>{formData.shop_mobile_number || '-'}</dd>
                    </div>
                    <div>
                      <dt>City &amp; PIN code</dt>
                      <dd>
                        {formData.city || '-'}
                        {formData.pin_code ? ` - ${formData.pin_code}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt>Delivery / Pickup</dt>
                      <dd>
                        Delivery: {formData.delivery_available ? 'Yes' : 'No'} |{' '}
                        Pickup: {formData.pickup_available ? 'Yes' : 'No'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="register-field">
                  <label
                    className="register-checkbox-row"
                    htmlFor="reg-confirm_details"
                  >
                    <input
                      id="reg-confirm_details"
                      type="checkbox"
                      className="register-checkbox"
                      checked={formData.confirm_details}
                      onChange={(e) =>
                        updateField('confirm_details', e.target.checked)
                      }
                    />
                    <span>
                      I confirm these details are correct and this is my shop.
                    </span>
                  </label>
                  {fieldErrors.confirm_details && (
                    <p className="register-field-error">
                      {fieldErrors.confirm_details}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="register-actions">
              {currentStep > 1 && (
                <button
                  type="button"
                  className="register-btn-secondary"
                  onClick={handleBack}
                  disabled={isSubmitting}
                >
                  Back
                </button>
              )}

              {currentStep < 3 ? (
                <button
                  type="button"
                  className="register-btn-primary"
                  onClick={handleContinue}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  className="register-btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="register-spinner" aria-hidden="true" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    'Create My Shop Account'
                  )}
                </button>
              )}
            </div>
          </form>

          <p className="register-footer-text">
            Already have an account?{' '}
            <Link to="/login" className="register-login-link">
              Login
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}

export default RegisterPage;

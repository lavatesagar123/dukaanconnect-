import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAccessToken, loginOwner } from '../api/auth';
import './LoginPage.css';

const COMING_SOON_MESSAGE =
  'This feature is coming soon. Please login with your shop account.';

function BrandBagIcon() {
  return (
    <svg
      className="login-brand-svg"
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
      <rect x="6" y="14" width="36" height="28" rx="7" fill="url(#dcBagGrad)" />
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
          id="dcBagGrad"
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

function WhatsAppIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 3.2C7.14 3.2 3.2 7.06 3.2 11.82C3.2 13.5 3.69 15.07 4.54 16.4L3.4 20.8L7.96 19.62C9.19 20.28 10.56 20.63 12 20.63C16.86 20.63 20.8 16.77 20.8 12.01C20.8 7.06 16.86 3.2 12 3.2Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 8.5C9.35 8.5 8.95 8.6 8.7 8.9C8.4 9.25 7.9 9.75 7.9 10.7C7.9 11.65 8.6 12.6 8.7 12.75C8.8 12.9 10.1 15 12.2 15.8C13.95 16.48 14.3 16.35 14.7 16.3C15.1 16.25 15.95 15.75 16.1 15.25C16.25 14.75 16.25 14.35 16.2 14.25C16.15 14.15 15.95 14.1 15.65 13.95C15.35 13.8 14.3 13.28 14.1 13.2C13.9 13.12 13.75 13.08 13.6 13.3C13.45 13.52 13 14.05 12.85 14.2C12.72 14.35 12.58 14.38 12.3 14.25C12 14.1 11.15 13.82 10.2 12.98C9.45 12.3 8.95 11.45 8.8 11.2C8.65 10.95 8.78 10.8 8.92 10.66C9.05 10.52 9.2 10.32 9.35 10.15C9.48 10 9.52 9.86 9.6 9.7C9.68 9.55 9.64 9.4 9.56 9.25C9.5 9.1 9.82 8.5 9.6 8.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

function SalesChartIcon() {
  return (
    <svg
      className="login-benefit-svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="4" y="14" width="3.5" height="6" rx="1" fill="currentColor" />
      <rect x="10" y="11" width="3.5" height="9" rx="1" fill="currentColor" />
      <rect x="16" y="8" width="3.5" height="12" rx="1" fill="currentColor" />
      <path
        d="M4.5 11.5L10 7.5L13.5 9.2L19.5 4.2M19.5 4.2H15.8M19.5 4.2V7.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg
      className="login-benefit-svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 3L4.5 6.2V11.6C4.5 16.4 7.7 20.3 12 21.6C16.3 20.3 19.5 16.4 19.5 11.6V6.2L12 3Z"
        fill="currentColor"
      />
      <path
        d="M8.7 12.1L10.9 14.3L15.4 9.7"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeroIllustration() {
  return (
    <svg
      className="login-hero-svg"
      viewBox="0 0 430 330"
      fill="none"
      role="img"
      aria-label="Shop connected to WhatsApp illustration"
    >
      {/* Mint circular backdrop */}
      <circle cx="242" cy="170" r="126" fill="#E3F7EA" opacity="0.88" />
      <circle cx="145" cy="95" r="56" fill="#ECFBF1" opacity="0.65" />

      {/* Ground shadow */}
      <ellipse cx="206" cy="296" rx="142" ry="9" fill="#CBEBD6" opacity="0.7" />

      {/* Sparkle rays */}
      <path
        d="M356 80L368 65"
        stroke="#0A9E47"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M366 96L388 91"
        stroke="#0A9E47"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M362 114L380 120"
        stroke="#0A9E47"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* Tilted smartphone */}
      <g transform="rotate(8 270 165)">
        <rect
          x="198"
          y="34"
          width="144"
          height="262"
          rx="22"
          fill="#0C3540"
        />
        <rect
          x="206"
          y="42"
          width="128"
          height="246"
          rx="16"
          fill="#FFFFFF"
        />
        {/* Speaker notch */}
        <rect x="252" y="49" width="36" height="4" rx="2" fill="#D5E2DA" />

        {/* Chat header WhatsApp bubble inside screen */}
        <path
          d="M270 74C247.9 74 230 91.5 230 113C230 121.1 232.5 128.6 236.9 134.8L232.2 152L250.4 147.2C256.4 150.3 263 152 270 152C292.1 152 310 134.5 310 113C310 91.5 292.1 74 270 74Z"
          fill="#16B74E"
        />
        <circle cx="270" cy="113" r="29" fill="#FFFFFF" />
        <path
          d="M270 89C256.7 89 246 99.5 246 112.5C246 117.6 247.6 122.4 250.5 126.2L247.5 137.4L259.2 134.3C262.6 135.9 266.2 136.7 270 136.7C283.3 136.7 294 126.2 294 113.2C294 99.5 283.3 89 270 89Z"
          fill="#16B74E"
        />
        <path
          d="M261.2 103.5C260.4 103.5 259.1 103.8 258.3 104.8C257.4 105.9 255.8 107.6 255.8 110.7C255.8 113.8 258.1 116.8 258.4 117.3C258.8 117.8 263.1 124.7 269.8 127.3C275.4 129.4 276.6 129 277.9 128.8C279.1 128.6 281.8 127 282.3 125.4C282.9 123.7 282.9 122.3 282.7 122C282.5 121.7 281.9 121.5 280.9 121C280 120.5 276.6 118.8 275.9 118.6C275.3 118.3 274.8 118.2 274.3 118.9C273.8 119.6 272.3 121.4 271.9 121.9C271.4 122.4 271 122.5 270 122C269.1 121.5 266.2 120.6 263.1 117.8C260.6 115.6 258.9 112.9 258.4 112C258 111.1 258.4 110.6 258.8 110.2C259.3 109.7 259.8 109 260.2 108.5C260.6 108 260.8 107.5 261.1 107C261.3 106.5 261.2 106 261 105.6C260.7 105.1 261.8 103.5 261.2 103.5Z"
          fill="#FFFFFF"
        />

        {/* Subtle message bubbles inside phone */}
        <rect x="220" y="175" width="76" height="10" rx="5" fill="#CFE1D9" />
        <rect x="220" y="191" width="54" height="8" rx="4" fill="#DCEAE3" />
        <rect x="220" y="213" width="84" height="22" rx="7" fill="#E9F5EE" />
        <rect x="229" y="221" width="44" height="6" rx="3" fill="#BBD5C6" />
        <rect x="220" y="245" width="60" height="8" rx="4" fill="#E2EFE7" />
      </g>

      {/* Floating green cart speech bubble badge */}
      <g transform="translate(274 156)">
        <path
          d="M14 0H66C73.7 0 80 6.3 80 14V52C80 59.7 73.7 66 66 66H33L18 79V66H14C6.3 66 0 59.7 0 52V14C0 6.3 6.3 0 14 0Z"
          fill="#0AB04C"
        />
        <path
          d="M19 19H25.5L30.2 38.5H54.5L59 24.5H27.8"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33.5" cy="46.8" r="3.6" fill="#FFFFFF" />
        <circle cx="51" cy="46.8" r="3.6" fill="#FFFFFF" />
      </g>

      {/* Left leaves behind shop */}
      <g fill="#12A94C">
        <path d="M58 292C44 274 36 250 48 238C60 226 70 258 68 292Z" />
        <path d="M72 292C60 274 60 248 72 240C84 232 86 264 80 292Z" fill="#0B8E3D" />
        <path d="M52 294C36 284 26 270 30 259C34 248 54 268 62 294Z" fill="#17C259" />
      </g>

      {/* Right leaves beside shop */}
      <g fill="#12A94C">
        <path d="M190 292C200 274 202 252 192 246C182 240 176 266 180 292Z" />
        <path d="M196 293C210 282 218 268 212 259C206 250 192 268 188 293Z" fill="#17C259" />
      </g>

      {/* Shop building */}
      <g>
        <rect
          x="74"
          y="214"
          width="112"
          height="80"
          rx="6"
          fill="#FFFFFF"
          stroke="#15444A"
          strokeWidth="2.5"
        />
        {/* Door */}
        <rect
          x="90"
          y="240"
          width="32"
          height="54"
          rx="2"
          fill="#1D8F9B"
          stroke="#103C42"
          strokeWidth="2"
        />
        <rect x="96" y="246" width="20" height="22" rx="1.5" fill="#70C7CF" />
        <circle cx="116" cy="272" r="2.2" fill="#0B2E33" />

        {/* Window */}
        <rect
          x="136"
          y="244"
          width="34"
          height="32"
          rx="2"
          fill="#B6E6F2"
          stroke="#15444A"
          strokeWidth="2.2"
        />
        <path d="M142 268L164 249" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

        {/* Awning roof */}
        <path d="M84 184H176L194 214H66L84 184Z" fill="#0BA547" />
        <path d="M99 184H115L108 214H86L99 184Z" fill="#FFFFFF" />
        <path d="M123 184H137L140 214H120L123 184Z" fill="#FFFFFF" />
        <path d="M145 184H161L174 214H152L145 184Z" fill="#FFFFFF" />

        {/* Awning scallops */}
        <g>
          <path d="M66 214H86A10 10 0 0 1 66 214Z" fill="#0A933F" />
          <path d="M86 214H108A11 11 0 0 1 86 214Z" fill="#E8F3EC" />
          <path d="M108 214H120A6 6 0 0 1 108 214Z" fill="#0A933F" />
          <path d="M120 214H140A10 10 0 0 1 120 214Z" fill="#E8F3EC" />
          <path d="M140 214H152A6 6 0 0 1 140 214Z" fill="#0A933F" />
          <path d="M152 214H174A11 11 0 0 1 152 214Z" fill="#E8F3EC" />
          <path d="M174 214H194A10 10 0 0 1 174 214Z" fill="#0A933F" />
        </g>
        <path d="M84 184H176" stroke="#087E35" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function MailIcon() {
  return (
    <svg className="login-input-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M4 7L12 13L20 7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="login-input-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8 10.5V7.8C8 5.6 9.8 3.8 12 3.8C14.2 3.8 16 5.6 16 7.8V10.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg className="login-eye-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M2.5 12C4.6 7.8 8 5.8 12 5.8C16 5.8 19.4 7.8 21.5 12C19.4 16.2 16 18.2 12 18.2C8 18.2 4.6 16.2 2.5 12Z" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      </svg>
    );
  }

  return (
    <svg className="login-eye-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2.5 12C4.6 7.8 8 5.8 12 5.8C16 5.8 19.4 7.8 21.5 12C19.4 16.2 16 18.2 12 18.2C8 18.2 4.6 16.2 2.5 12Z" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      <path d="M4 4L20 20" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function LoginArrowIcon() {
  return (
    <svg className="login-btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M10 4.5H17.5C18.6 4.5 19.5 5.4 19.5 6.5V17.5C19.5 18.6 18.6 19.5 17.5 19.5H10" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M4 12H14M14 12L10.5 8.5M14 12L10.5 15.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoginPage() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (getAccessToken()) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  function clearFeedback() {
    if (formError) {
      setFormError('');
    }
    if (infoMessage) {
      setInfoMessage('');
    }
  }

  function handleIdentifierChange(event) {
    setIdentifier(event.target.value);
    clearFeedback();
    if (fieldErrors.identifier) {
      setFieldErrors((prev) => ({ ...prev, identifier: '' }));
    }
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    clearFeedback();
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: '' }));
    }
  }

  function handleComingSoon() {
    setFormError('');
    setInfoMessage(COMING_SOON_MESSAGE);
  }

  function validateForm() {
    const errors = {};
    if (!identifier.trim()) {
      errors.identifier = 'Email, username, or mobile number is required.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setInfoMessage('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await loginOwner(identifier.trim(), password, rememberMe);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error.response && error.response.status === 401) {
        setFormError('Invalid email/mobile number or password.');
      } else {
        setFormError(
          'Login service is not ready or server is off. Please try again later.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      {/* Decorative soft background waves */}
      <svg
        className="login-bg-wave-top"
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 0H260C180 65 95 100 0 155V0Z"
          fill="#DCF8E5"
          opacity="0.85"
        />
        <path
          d="M540 0H920C820 90 660 150 520 130C470 120 490 50 540 0Z"
          fill="#ECFAF1"
          opacity="0.8"
        />
        <path
          d="M1260 0H1440V145C1370 110 1315 65 1260 0Z"
          fill="#E8F9EE"
          opacity="0.9"
        />
      </svg>

      <div className="login-bg-circle-top" aria-hidden="true" />
      <div className="login-bg-circle-right" aria-hidden="true" />

      <svg
        className="login-bg-wave-bottom"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 80C150 28 310 115 510 135C760 160 1050 110 1440 160V200H0V80Z"
          fill="url(#dcBottomWave)"
        />
        <path
          d="M0 118C180 78 360 145 580 156C820 168 1120 128 1440 172V200H0V118Z"
          fill="#22C462"
          opacity="0.18"
        />
        <defs>
          <linearGradient
            id="dcBottomWave"
            x1="0"
            y1="140"
            x2="960"
            y2="140"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#0EB953" />
            <stop offset="0.32" stopColor="#6CE098" stopOpacity="0.65" />
            <stop offset="0.65" stopColor="#E5F8EC" stopOpacity="0.7" />
            <stop offset="1" stopColor="#F5FCF7" stopOpacity="0.5" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top Header */}
      <header className="login-header">
        <div className="login-header-inner">
          <div className="login-logo">
            <BrandBagIcon />
            <span className="login-logo-text">
              <span className="login-logo-dukaan">Dukaan</span>
              <span className="login-logo-connect">Connect</span>
            </span>
          </div>
          <p className="login-header-tagline">Order &bull; Pay &bull; Grow</p>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="login-main">
        {/* Left Hero Column */}
        <section className="login-hero" aria-label="About DukaanConnect">
          <div className="login-hero-text-col">
            <h1 className="login-hero-heading">
              Your Shop
              <br />
              in <span className="login-hero-highlight">WhatsApp</span>
            </h1>
            <p className="login-hero-subtext">
              Let customers order easily,
              <br />
              and manage your business effortlessly.
            </p>

            <ul className="login-benefits">
              <li className="login-benefit-item">
                <span className="login-benefit-circle">
                  <WhatsAppIcon className="login-benefit-svg" />
                </span>
                <span className="login-benefit-text">
                  Get Orders
                  <br />
                  on WhatsApp
                </span>
              </li>
              <li className="login-benefit-item">
                <span className="login-benefit-circle">
                  <SalesChartIcon />
                </span>
                <span className="login-benefit-text">
                  Track Sales
                  <br />
                  in Real-Time
                </span>
              </li>
              <li className="login-benefit-item">
                <span className="login-benefit-circle">
                  <ShieldCheckIcon />
                </span>
                <span className="login-benefit-text">
                  Manage Your Shop
                  <br />
                  with Ease
                </span>
              </li>
            </ul>
          </div>

          <div className="login-hero-illustration">
            <HeroIllustration />
          </div>
        </section>

        {/* Right Login Column */}
        <section className="login-form-section" aria-labelledby="login-heading">
          <div className="login-form-box">
            <h2 id="login-heading" className="login-card-title">
              Welcome Back!
            </h2>
            <p className="login-card-subtitle">Login to your shop dashboard</p>

            {formError && (
              <div className="login-alert login-alert-error" role="alert">
                {formError}
              </div>
            )}

            {infoMessage && (
              <div className="login-alert login-alert-info" role="status">
                {infoMessage}
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="login-field">
                <label htmlFor="login-identifier" className="login-sr-only">
                  Email or Mobile Number
                </label>
                <div className="login-input-wrap">
                  <MailIcon />
                  <input
                    id="login-identifier"
                    name="identifier"
                    type="text"
                    className={`login-input${
                      fieldErrors.identifier ? ' login-input-error' : ''
                    }`}
                    placeholder="Email or Mobile Number"
                    autoComplete="username"
                    value={identifier}
                    onChange={handleIdentifierChange}
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    aria-describedby={
                      fieldErrors.identifier
                        ? 'login-identifier-error'
                        : undefined
                    }
                  />
                </div>
                {fieldErrors.identifier && (
                  <p id="login-identifier-error" className="login-field-error">
                    {fieldErrors.identifier}
                  </p>
                )}
              </div>

              <div className="login-field">
                <label htmlFor="login-password" className="login-sr-only">
                  Password
                </label>
                <div className="login-input-wrap">
                  <LockIcon />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`login-input login-input-password${
                      fieldErrors.password ? ' login-input-error' : ''
                    }`}
                    placeholder="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={handlePasswordChange}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'login-password-error' : undefined
                    }
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="login-password-error" className="login-field-error">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="login-options-row">
                <label className="login-remember-label" htmlFor="login-remember">
                  <input
                    id="login-remember"
                    type="checkbox"
                    className="login-checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  <span>Remember Me</span>
                </label>

                <button
                  type="button"
                  className="login-link-btn"
                  onClick={handleComingSoon}
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="login-spinner" aria-hidden="true" />
                    <span>Logging in...</span>
                  </>
                ) : (
                  <>
                    <LoginArrowIcon />
                    <span>Login</span>
                  </>
                )}
              </button>
            </form>

            <div className="login-divider" aria-hidden="true">
              <span className="login-divider-line" />
              <span className="login-divider-text">or</span>
              <span className="login-divider-line" />
            </div>

            <button
              type="button"
              className="login-whatsapp-btn"
              onClick={handleComingSoon}
            >
              <WhatsAppIcon className="login-wa-btn-icon" />
              <span>Continue with WhatsApp</span>
            </button>

            <p className="login-register-text">
              New to DukaanConnect?{' '}
              <button
                type="button"
                className="login-link-btn login-register-link"
                onClick={() => navigate('/register')}
              >
                Register Now
              </button>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default LoginPage;

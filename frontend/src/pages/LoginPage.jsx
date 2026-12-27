import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAccessToken, getUserRole, loginOwner } from '../api/auth';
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
        d="M20.52 3.48A11.86 11.86 0 0 0 12.04 0C5.46 0 .1 5.36.1 11.94c0 2.1.55 4.15 1.59 5.96L0 24l6.25-1.64a11.9 11.9 0 0 0 5.78 1.47h.01c6.58 0 11.94-5.36 11.94-11.94 0-3.19-1.24-6.19-3.46-8.41ZM12.04 21.8h-.01a9.86 9.86 0 0 1-5.02-1.38l-.36-.21-3.71.97.99-3.62-.24-.37a9.84 9.84 0 0 1-1.51-5.25c0-5.45 4.43-9.88 9.88-9.88 2.64 0 5.12 1.03 6.98 2.9a9.81 9.81 0 0 1 2.89 6.99c0 5.45-4.44 9.85-9.89 9.85Zm5.42-7.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.09 3.19 5.06 4.47.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"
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
        <g transform="translate(230 74) scale(3.333)">
          <path
            d="M20.52 3.48A11.86 11.86 0 0 0 12.04 0C5.46 0 .1 5.36.1 11.94c0 2.1.55 4.15 1.59 5.96L0 24l6.25-1.64a11.9 11.9 0 0 0 5.78 1.47h.01c6.58 0 11.94-5.36 11.94-11.94 0-3.19-1.24-6.19-3.46-8.41ZM12.04 21.8h-.01a9.86 9.86 0 0 1-5.02-1.38l-.36-.21-3.71.97.99-3.62-.24-.37a9.84 9.84 0 0 1-1.51-5.25c0-5.45 4.43-9.88 9.88-9.88 2.64 0 5.12 1.03 6.98 2.9a9.81 9.81 0 0 1 2.89 6.99c0 5.45-4.44 9.85-9.89 9.85Z"
            fill="#16B74E"
          />
          <circle cx="12.04" cy="11.94" r="9.6" fill="#16B74E" />
          <path
            d="M17.46 14.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.87 1.21 3.07.15.2 2.09 3.19 5.06 4.47.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"
            fill="#FFFFFF"
          />
        </g>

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
      const target = getUserRole() === 'SUPER_ADMIN' ? '/admin' : '/dashboard';
      navigate(target, { replace: true });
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
      const data = await loginOwner(identifier.trim(), password, rememberMe);
      const role = data?.user?.role;
      navigate(role === 'SUPER_ADMIN' ? '/admin' : '/dashboard', {
        replace: true,
      });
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

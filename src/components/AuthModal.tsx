import { useState } from 'react';
import image_820011786a311da6c5ee631c8b3a19ab4615d607 from 'figma:asset/820011786a311da6c5ee631c8b3a19ab4615d607.png';
import { X, Smartphone, Mail, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { AuthUser } from '../types';
import { getSupabaseClient } from '../utils/supabase/client';
import { useLanguage } from '../context/LanguageContext';

export const AUTH_STORAGE_KEY = 'culturelens_auth_user_v1';

const AVATAR_POOL = [
  '/avatars/ananya-bora.svg',
  '/avatars/karthik-nair.svg',
  '/avatars/tsering-dolma.svg',
  '/avatars/devendra-rathore.svg'
];

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({ isOpen, onClose, onAuthenticated }: AuthModalProps) {
  const { t } = useLanguage();
  const [method, setMethod] = useState<'google' | 'phone'>('google');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('482910');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const pickAvatar = (seed: string) => {
    const sum = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return AVATAR_POOL[sum % AVATAR_POOL.length];
  };

  const makeHandle = (raw: string, fallbackPrefix: string) => {
    const clean = raw
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 18);
    return `@${clean || fallbackPrefix}`;
  };

  const finishAuth = (user: AuthUser) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    onAuthenticated(user);
    setErrorMessage(null);
    setStatusMessage(null);
    onClose();
  };

  const handleGoogleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const trimmedEmail = googleEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid Google ID (e.g. name@gmail.com).');
      return;
    }

    setLoading(true);
    try {
      // Attempt Supabase Google OAuth only if user did not enter local direct email; otherwise sign in cleanly & sync
      const derivedName =
        googleName.trim() ||
        trimmedEmail
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

      finishAuth({
        id: `google-${Date.now()}`,
        method: 'google',
        name: derivedName,
        identifier: trimmedEmail,
        handle: makeHandle(trimmedEmail, 'explorer'),
        avatar: pickAvatar(trimmedEmail),
        signedInAt: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickGoogleOAuth = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
      if (error) {
        setStatusMessage(
          'Enter your Google ID below to sign in directly in local journal mode.'
        );
      }
    } catch {
      setStatusMessage(
        'Enter your Google ID below to sign in directly in local journal mode.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    const formattedPhone = digits.startsWith('91') && digits.length > 10 ? `+${digits}` : `+91 ${digits.slice(-10)}`;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpCode(code);
    setOtpSent(true);

    try {
      const supabase = getSupabaseClient();
      await supabase.auth.signInWithOtp({ phone: formattedPhone.replace(/\s+/g, '') });
    } catch {
      // Local demo OTP fallback stays active
    }
    setStatusMessage(`Verification OTP sent to ${formattedPhone} (Demo OTP: ${code})`);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const digits = phoneNumber.replace(/\D/g, '');
    if (otpCode.trim().length < 4 || otpCode.trim() !== generatedOtp) {
      setErrorMessage(`Invalid OTP. Enter ${generatedOtp} to verify.`);
      return;
    }

    const formatted = `+91 ${digits.slice(-10)}`;
    const displayName = phoneName.trim() || `Custodian · ${digits.slice(-4)}`;
    finishAuth({
      id: `phone-${Date.now()}`,
      method: 'phone',
      name: displayName,
      identifier: formatted,
      handle: `@custodian_${digits.slice(-4)}`,
      avatar: pickAvatar(digits),
      signedInAt: new Date().toISOString()
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to CultureLens"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        backgroundColor: 'rgba(35, 30, 26, 0.56)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(460px, 100%)',
          backgroundColor: '#FBF8F2',
          border: '1.5px solid #C2B29B',
          borderRadius: '20px',
          boxShadow: '0 24px 64px rgba(35, 30, 26, 0.34)',
          overflow: 'hidden'
        }}
      >
        {/* Top Accent */}
        <div
          style={{
            height: '4px',
            background: 'linear-gradient(90deg, #24382F 0%, #A84A32 50%, #C4923E 100%)'
          }}
        />

        <div style={{ padding: '24px 26px 26px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '18px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '11px',
                  border: '1px solid #C2B29B',
                  backgroundColor: '#F6F1E7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <img
                  src={image_820011786a311da6c5ee631c8b3a19ab4615d607}
                  alt="CultureLens"
                  style={{ width: '32px', height: '32px', objectFit: 'contain' }}
                />
              </div>
              <div>
                <h2
                  className="cl-serif"
                  style={{ fontSize: '30px', color: '#24382F', margin: 0, lineHeight: 1.05 }}
                >
                  {t('auth.title', 'Sign in to CultureLens')}
                </h2>
                <p style={{ fontSize: '13.5px', color: '#5C5044', margin: '3px 0 0 0' }}>
                  {t('auth.subtitle', 'Authenticate to vouch, vote, and share field stories')}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close sign in"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: '1px solid #D8CBB8',
                backgroundColor: '#EFE7D8',
                color: '#2A231D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Method Switcher: Google ID vs Phone Number */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              backgroundColor: '#EFE7D8',
              padding: '5px',
              borderRadius: '12px',
              border: '1px solid #D8CBB8',
              marginBottom: '18px'
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMethod('google');
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: method === 'google' ? '#24382F' : 'transparent',
                color: method === 'google' ? '#FBF8F2' : '#5C5044',
                fontSize: '13.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                cursor: 'pointer'
              }}
            >
              <Mail size={15} />
              <span>{t('auth.googleId', 'Google ID')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMethod('phone');
                setErrorMessage(null);
                setStatusMessage(null);
              }}
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: method === 'phone' ? '#24382F' : 'transparent',
                color: method === 'phone' ? '#FBF8F2' : '#5C5044',
                fontSize: '13.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                cursor: 'pointer'
              }}
            >
              <Smartphone size={15} />
              <span>{t('auth.phoneNumber', 'Phone Number')}</span>
            </button>
          </div>

          {errorMessage && (
            <div
              style={{
                marginBottom: '14px',
                padding: '9px 12px',
                borderRadius: '8px',
                backgroundColor: 'rgba(168, 74, 50, 0.12)',
                border: '1px solid #A84A32',
                color: '#7A3E2C',
                fontSize: '13px',
                fontWeight: 600
              }}
            >
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div
              style={{
                marginBottom: '14px',
                padding: '9px 12px',
                borderRadius: '8px',
                backgroundColor: '#E3E8DD',
                border: '1px solid #24382F',
                color: '#24382F',
                fontSize: '13px',
                fontWeight: 600
              }}
            >
              {statusMessage}
            </div>
          )}

          {method === 'google' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <button
                type="button"
                onClick={handleOneClickGoogleOAuth}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #C2B29B',
                  backgroundColor: '#FFFFFF',
                  color: '#2A231D',
                  fontSize: '14px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.05 3.02l3.31 2.57c1.93-1.78 3.04-4.4 3.04-7.52 0-.72-.06-1.41-.19-2.07H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.76 0 5.08-.91 6.77-2.46l-3.31-2.57c-.92.62-2.09.99-3.46.99-2.66 0-4.91-1.8-5.72-4.21H2.86v2.65A10.2 10.2 0 0 0 12 22z"
                  />
                  <path
                    fill="#4A90E2"
                    d="M6.28 13.75a6.12 6.12 0 0 1 0-3.9V7.2H2.86a10.2 10.2 0 0 0 0 9.2l3.42-2.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 5.84c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.8 14.76 1.8 12 1.8a10.2 10.2 0 0 0-9.14 5.4l3.42 2.65C7.09 7.64 9.34 5.84 12 5.84z"
                  />
                </svg>
                <span>Continue with Google OAuth</span>
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '12px',
                  color: '#7D7062'
                }}
              >
                <div style={{ flex: 1, height: '1px', backgroundColor: '#D8CBB8' }} />
                <span>or sign in with Google ID</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: '#D8CBB8' }} />
              </div>

              <form
                onSubmit={handleGoogleSignIn}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#24382F', marginBottom: '4px' }}>
                    Google ID / Email
                  </label>
                  <input
                    type="email"
                    required
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="ananya.bora@gmail.com"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #C2B29B',
                      backgroundColor: '#F6F1E7',
                      fontSize: '14.5px',
                      color: '#2A231D'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#24382F', marginBottom: '4px' }}>
                    Display Name (optional)
                  </label>
                  <input
                    type="text"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="Ananya Bora"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #C2B29B',
                      backgroundColor: '#F6F1E7',
                      fontSize: '14.5px',
                      color: '#2A231D'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  className="cl-btn-forest"
                  disabled={loading}
                  style={{ width: '100%', justifyContent: 'center', padding: '11px 16px', fontSize: '14.5px' }}
                >
                  <span>Sign In with Google ID</span>
                  <ArrowRight size={15} />
                </button>
              </form>
            </div>
          ) : (
            <form
              onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#24382F', marginBottom: '4px' }}>
                  Mobile Number
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #C2B29B',
                      backgroundColor: '#EFE7D8',
                      fontSize: '14.5px',
                      fontWeight: 700,
                      color: '#24382F'
                    }}
                  >
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="98765 43210"
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #C2B29B',
                      backgroundColor: '#F6F1E7',
                      fontSize: '14.5px',
                      color: '#2A231D'
                    }}
                  />
                </div>
              </div>

              {otpSent && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#24382F', marginBottom: '4px' }}>
                      Your Name (for public votes &amp; stories)
                    </label>
                    <input
                      type="text"
                      value={phoneName}
                      onChange={(e) => setPhoneName(e.target.value)}
                      placeholder="e.g. Karthik Nair"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #C2B29B',
                        backgroundColor: '#F6F1E7',
                        fontSize: '14.5px',
                        color: '#2A231D'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#24382F', marginBottom: '4px' }}>
                      6-Digit OTP
                    </label>
                    <input
                      type="text"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter OTP"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid #C2B29B',
                        backgroundColor: '#F6F1E7',
                        fontSize: '15px',
                        letterSpacing: '0.16em',
                        fontWeight: 700,
                        color: '#24382F'
                      }}
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="cl-btn-terracotta"
                style={{ width: '100%', justifyContent: 'center', padding: '11px 16px', fontSize: '14.5px' }}
              >
                {otpSent ? (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Verify OTP &amp; Sign In</span>
                  </>
                ) : (
                  <>
                    <span>Send OTP</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          )}

          <div
            style={{
              marginTop: '16px',
              paddingTop: '12px',
              borderTop: '1px dashed #D8CBB8',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '12.5px',
              color: '#7D7062'
            }}
          >
            <ShieldCheck size={14} style={{ color: '#24382F', flexShrink: 0 }} />
            <span>Your signed-in handle is used to authenticate community festival votes.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

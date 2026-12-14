import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  signOut,
  onAuthStateChanged,
  User,
  updateProfile
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: (import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: (import.meta as any).env?.VITE_FIREBASE_APP_ID?.trim() || ''
};

let activeRecaptcha: RecaptchaVerifier | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

export function getMissingFirebaseKeys(): string[] {
  const required: [string, string][] = [
    ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
    ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['VITE_FIREBASE_APP_ID', firebaseConfig.appId]
  ];
  return required.filter(([, val]) => !val).map(([key]) => key);
}

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    const missing = getMissingFirebaseKeys().join(', ');
    throw new Error(
      `Firebase is not configured (${missing} missing). Add your Firebase Web App credentials in Vercel Environment Variables or .env.local.`
    );
  }
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export function normalizePhoneE164(rawInput: string, defaultCountryCode = '+91'): string {
  const trimmed = rawInput.trim();
  const compact = trimmed.replace(/[\s()-]/g, '');

  if (/^\+[1-9]\d{7,14}$/.test(compact)) {
    return compact;
  }

  const digits = compact.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${defaultCountryCode}${digits}`;
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }

  throw new Error(
    'Enter a valid mobile number with country code (e.g., +91 98765 43210).'
  );
}

export function clearRecaptchaVerifier(containerId?: string): void {
  if (activeRecaptcha) {
    try {
      activeRecaptcha.clear();
    } catch {
      // Ignore cleanup errors if DOM element was unmounted
    }
    activeRecaptcha = null;
  }
  if (typeof document !== 'undefined' && containerId) {
    const el = document.getElementById(containerId);
    if (el) {
      el.innerHTML = '';
    }
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function sendFirebasePhoneOtp(
  e164Phone: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  const auth = getFirebaseAuth();
  clearRecaptchaVerifier(recaptchaContainerId);

  const containerEl =
    typeof document !== 'undefined' ? document.getElementById(recaptchaContainerId) : null;
  if (!containerEl) {
    throw new Error('reCAPTCHA container is not mounted. Please reopen Sign In and try again.');
  }

  const verifier = new RecaptchaVerifier(auth, containerEl, {
    size: 'invisible'
  });
  activeRecaptcha = verifier;

  try {
    await verifier.render();
    const confirmation = await signInWithPhoneNumber(auth, e164Phone, verifier);
    return confirmation;
  } catch (err) {
    clearRecaptchaVerifier(recaptchaContainerId);
    throw err;
  }
}

export async function confirmFirebasePhoneOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string,
  displayName?: string
): Promise<User> {
  const credential = await confirmationResult.confirm(otpCode.trim());
  const cleanName = displayName?.trim();
  if (cleanName && credential.user.displayName !== cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured()) {
    return () => {};
  }
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}

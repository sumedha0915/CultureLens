import { User } from 'firebase/auth';
import { AuthUser } from '../types';

const AVATAR_POOL = [
  '/avatars/ananya-bora.svg',
  '/avatars/karthik-nair.svg',
  '/avatars/tsering-dolma.svg',
  '/avatars/devendra-rathore.svg'
];

export function pickAvatarForSeed(seed: string): string {
  const sum = seed.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return AVATAR_POOL[sum % AVATAR_POOL.length];
}

export function buildHandle(raw: string, fallbackPrefix: string): string {
  const clean = raw
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);
  return `@${clean || fallbackPrefix}`;
}

export function formatFirebaseAuthError(error: unknown): string {
  const err = error as { code?: string; message?: string };
  const code = err?.code || '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by the browser. Please allow popups for this site.';
    case 'auth/invalid-phone-number':
      return 'Invalid phone number format. Use E.164 format with country code (e.g., +91 98765 43210).';
    case 'auth/missing-phone-number':
      return 'Please enter your mobile number first.';
    case 'auth/too-many-requests':
      return 'Too many OTP attempts from this device or number. Please wait a few minutes before retrying.';
    case 'auth/quota-exceeded':
      return 'Firebase SMS quota exceeded for this project. Check your Firebase Authentication SMS plan.';
    case 'auth/billing-not-enabled':
      return 'Firebase Phone SMS requires billing / Blaze plan enabled for live SMS delivery in this project.';
    case 'auth/invalid-verification-code':
      return 'The 6-digit OTP code is incorrect. Please check your SMS and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Please request a new OTP.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification failed. Please reload the modal and retry.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is disabled in Firebase Console. Enable Google and Phone providers under Authentication → Sign-in method.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

export function mapFirebaseUserToAuthUser(
  user: User,
  overrideName?: string,
  verifiedByServer = false
): AuthUser {
  const isPhone = Boolean(user.phoneNumber && !user.email);
  const identifier = user.email || user.phoneNumber || user.uid;
  const fallbackName = isPhone
    ? `Custodian · ${(user.phoneNumber || '').slice(-4) || 'IN'}`
    : (user.email || 'explorer').split('@')[0].replace(/[._-]+/g, ' ');
  const name = overrideName?.trim() || user.displayName?.trim() || fallbackName;
  const handle = isPhone
    ? `@custodian_${(user.phoneNumber || user.uid).slice(-4)}`
    : buildHandle(user.email || name, 'explorer');

  return {
    id: user.uid,
    uid: user.uid,
    method: isPhone ? 'phone' : 'google',
    name,
    identifier,
    handle,
    avatar: user.photoURL || pickAvatarForSeed(identifier),
    signedInAt: new Date().toISOString(),
    verifiedByServer
  };
}

/**
 * Exchanges the short-lived Firebase ID token with `/api/auth/login` so the
 * Vercel serverless backend cryptographically verifies the token via
 * `firebase-admin` and upserts the verified profile in Supabase.
 */
export async function syncFirebaseSessionWithBackend(
  user: User,
  preferredName?: string
): Promise<AuthUser> {
  const idToken = await user.getIdToken();
  const baseUrl = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/$/, '');
  const endpoint = `${baseUrl}/api/auth/login`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({
      displayName: preferredName?.trim() || user.displayName || undefined
    })
  });

  if (response.status === 404 && typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    // Plain `vite dev` does not serve Vercel `/api/*` serverless routes unless running `vercel dev`.
    // Firebase has already verified the user client-side; return un-synced status honestly.
    return mapFirebaseUserToAuthUser(user, preferredName, false);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Backend session verification failed (${response.status}).`);
  }

  const verifiedUser = data?.user;
  if (!verifiedUser?.uid) {
    throw new Error('Server did not return a verified user profile.');
  }

  return {
    id: verifiedUser.uid,
    uid: verifiedUser.uid,
    method: verifiedUser.method === 'phone' ? 'phone' : 'google',
    name: verifiedUser.name || user.displayName || 'CultureLens Member',
    identifier: verifiedUser.email || verifiedUser.phone || user.email || user.phoneNumber || verifiedUser.uid,
    handle: verifiedUser.handle || buildHandle(verifiedUser.email || verifiedUser.name || 'member', 'member'),
    avatar: verifiedUser.avatar || user.photoURL || pickAvatarForSeed(verifiedUser.uid),
    signedInAt: verifiedUser.lastLoginAt || new Date().toISOString(),
    verifiedByServer: true
  };
}

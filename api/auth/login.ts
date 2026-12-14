import type { IncomingMessage, ServerResponse } from 'node:http';
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createClient } from '@jsr/supabase__supabase-js';

interface ApiRequest extends IncomingMessage {
  body?: Record<string, unknown>;
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
}

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson);
    if (typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return initializeApp({
      credential: cert(parsed)
    });
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey
      })
    });
  }

  throw new Error(
    'Firebase Admin SDK credentials are missing on the server. Configure FIREBASE_SERVICE_ACCOUNT_KEY (or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) in Vercel Environment Variables.'
  );
}

function buildHandle(raw: string, fallback: string): string {
  const clean = raw
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);
  return `@${clean || fallback}`;
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += String(chunk);
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const allowedOrigin = process.env.FRONTEND_URL || '*';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Empty Firebase ID token.' });
    return;
  }

  let adminApp: App;
  try {
    adminApp = getFirebaseAdminApp();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firebase Admin configuration error.';
    res.status(503).json({ error: message });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken, true);
    const body = await readJsonBody(req);
    const preferredName = typeof body.displayName === 'string' ? body.displayName.trim() : '';

    const signInProvider = decoded.firebase?.sign_in_provider;
    const isPhone = signInProvider === 'phone' || (Boolean(decoded.phone_number) && !decoded.email);
    const method: 'google' | 'phone' = isPhone ? 'phone' : 'google';

    const email = decoded.email || null;
    const phone = decoded.phone_number || null;
    const displayName =
      preferredName ||
      decoded.name ||
      (phone ? `Custodian · ${phone.slice(-4)}` : email?.split('@')[0] || 'CultureLens Member');
    const handle = phone
      ? `@custodian_${phone.slice(-4)}`
      : buildHandle(email || displayName, 'explorer');
    const avatar = decoded.picture || null;
    const nowIso = new Date().toISOString();

    let supabaseSynced = false;
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const supabaseServerKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseServerKey) {
      const supabase = createClient(supabaseUrl, supabaseServerKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });

      const { error: upsertError } = await supabase.from('community_profiles').upsert(
        {
          firebase_uid: decoded.uid,
          auth_method: method,
          email,
          phone,
          display_name: displayName,
          handle,
          avatar_url: avatar,
          last_login_at: nowIso,
          updated_at: nowIso
        },
        { onConflict: 'firebase_uid' }
      );

      if (!upsertError) {
        supabaseSynced = true;
      } else {
        console.warn('Supabase community_profiles upsert warning:', upsertError.message);
      }
    }

    res.status(200).json({
      user: {
        uid: decoded.uid,
        method,
        email,
        phone,
        name: displayName,
        handle,
        avatar,
        lastLoginAt: nowIso,
        supabaseSynced
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid or expired Firebase ID token.';
    res.status(401).json({ error: message });
  }
}

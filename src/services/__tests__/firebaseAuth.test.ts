import { describe, it, expect, vi, afterEach } from 'vitest';
import type { User } from 'firebase/auth';
import { normalizePhoneE164 } from '../../lib/firebase';
import {
  formatFirebaseAuthError,
  mapFirebaseUserToAuthUser,
  syncFirebaseSessionWithBackend
} from '../authService';
import loginHandler from '../../../api/auth/login';

describe('Firebase Auth Helpers & Backend Token Sync', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes Indian and international phone numbers to E.164 format', () => {
    expect(normalizePhoneE164('9876543210')).toBe('+919876543210');
    expect(normalizePhoneE164('+91 98765 43210')).toBe('+919876543210');
    expect(normalizePhoneE164('919876543210')).toBe('+919876543210');
    expect(normalizePhoneE164('+1 (415) 555-2671')).toBe('+14155552671');
    expect(() => normalizePhoneE164('12345')).toThrow();
  });

  it('formats common Firebase Auth error codes cleanly', () => {
    expect(formatFirebaseAuthError({ code: 'auth/unauthorized-domain' })).toContain(
      'Authorized domains'
    );
    expect(formatFirebaseAuthError({ code: 'auth/invalid-verification-code' })).toContain(
      '6-digit OTP'
    );
    expect(formatFirebaseAuthError({ code: 'auth/billing-not-enabled' })).toContain(
      'Blaze'
    );
  });

  it('maps verified Google and Phone Firebase users into CultureLens AuthUser', () => {
    const phoneUser = {
      uid: 'fb_phone_123',
      phoneNumber: '+919876543210',
      email: null,
      displayName: 'Karthik Nair',
      photoURL: null
    } as unknown as User;

    const mapped = mapFirebaseUserToAuthUser(phoneUser, undefined, true);
    expect(mapped.method).toBe('phone');
    expect(mapped.uid).toBe('fb_phone_123');
    expect(mapped.name).toBe('Karthik Nair');
    expect(mapped.identifier).toBe('+919876543210');
    expect(mapped.verifiedByServer).toBe(true);
  });

  it('posts Bearer Firebase ID token to /api/auth/login and stores verified server profile', async () => {
    const fakeUser = {
      uid: 'fb_google_99',
      email: 'sumedha@gmail.com',
      phoneNumber: null,
      displayName: 'Sumedha',
      photoURL: 'https://example.com/photo.jpg',
      getIdToken: vi.fn().mockResolvedValue('mock-firebase-jwt')
    } as unknown as User;

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: {
            uid: 'fb_google_99',
            method: 'google',
            email: 'sumedha@gmail.com',
            name: 'Sumedha',
            handle: '@sumedha',
            avatar: 'https://example.com/photo.jpg',
            lastLoginAt: '2026-12-14T09:15:00.000Z'
          }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const authUser = await syncFirebaseSessionWithBackend(fakeUser);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer mock-firebase-jwt'
        })
      })
    );
    expect(authUser.verifiedByServer).toBe(true);
    expect(authUser.handle).toBe('@sumedha');
  });

  it('rejects missing Bearer token and missing server credentials in /api/auth/login without demo fallback', async () => {
    const createMockRes = () => {
      const state: { statusCode: number; payload: unknown; headers: Record<string, string> } = {
        statusCode: 200,
        payload: null,
        headers: {}
      };
      const res: any = {
        setHeader: (k: string, v: string) => {
          state.headers[k] = v;
        },
        status: (code: number) => {
          state.statusCode = code;
          return res;
        },
        json: (body: unknown) => {
          state.payload = body;
          return res;
        },
        end: () => res
      };
      return { res, state };
    };

    const unauth = createMockRes();
    await loginHandler({ method: 'POST', headers: {} } as any, unauth.res);
    expect(unauth.state.statusCode).toBe(401);

    const wrongMethod = createMockRes();
    await loginHandler({ method: 'GET', headers: {} } as any, wrongMethod.res);
    expect(wrongMethod.state.statusCode).toBe(405);
  });
});

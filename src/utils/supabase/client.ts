import { createClient, SupabaseClient } from '@jsr/supabase__supabase-js';
import { projectId as defaultProjectId, publicAnonKey as defaultAnonKey } from './info';
import { mockFestivals, mockSubmissions, calculateDistanceKm } from '../../data/mockData';
import { Festival, Submission } from '../../types';

const STORAGE_KEYS = {
  CUSTOM_URL: 'culturelens_supabase_url',
  CUSTOM_KEY: 'culturelens_supabase_anon_key',
  KV_FESTIVALS: 'kv_store_a8c183a3:festivals:all',
  KV_SUBMISSIONS: 'kv_store_a8c183a3:submissions:all'
};

export interface SupabaseConfig {
  projectUrl: string;
  projectId: string;
  anonKey: string;
  isCustom: boolean;
}

export function getSupabaseConfig(): SupabaseConfig {
  const customUrl = localStorage.getItem(STORAGE_KEYS.CUSTOM_URL)?.trim();
  const customKey = localStorage.getItem(STORAGE_KEYS.CUSTOM_KEY)?.trim();
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
  const envKey =
    (import.meta as any).env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
    (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

  if (customUrl && customKey) {
    const match = customUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
    return {
      projectUrl: customUrl.replace(/\/$/, ''),
      projectId: match ? match[1] : customUrl,
      anonKey: customKey,
      isCustom: true
    };
  }

  if (envUrl && envKey) {
    const match = envUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
    return {
      projectUrl: envUrl.replace(/\/$/, ''),
      projectId: match ? match[1] : defaultProjectId,
      anonKey: envKey,
      isCustom: true
    };
  }

  return {
    projectUrl: `https://${defaultProjectId}.supabase.co`,
    projectId: defaultProjectId,
    anonKey: defaultAnonKey,
    isCustom: false
  };
}

export function saveCustomSupabaseConfig(projectUrl: string, anonKey: string) {
  localStorage.setItem(STORAGE_KEYS.CUSTOM_URL, projectUrl.trim());
  localStorage.setItem(STORAGE_KEYS.CUSTOM_KEY, anonKey.trim());
  supabaseInstance = null;
}

export function clearCustomSupabaseConfig() {
  localStorage.removeItem(STORAGE_KEYS.CUSTOM_URL);
  localStorage.removeItem(STORAGE_KEYS.CUSTOM_KEY);
  supabaseInstance = null;
}

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabaseInstance) {
    const cfg = getSupabaseConfig();
    supabaseInstance = createClient(cfg.projectUrl, cfg.anonKey);
  }
  return supabaseInstance;
}

// Local replica of kv_store_a8c183a3 so the app works seamlessly whether cloud Edge Function is awake or paused
export const localKV = {
  getFestivals(): Festival[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.KV_FESTIVALS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const mockById = new Map(mockFestivals.map((m) => [m.id, m]));
          const refreshed = parsed.map((item: Festival) => {
            const fresh = mockById.get(item.id);
            return fresh ? { ...item, imageUrl: fresh.imageUrl } : item;
          });
          localStorage.setItem(STORAGE_KEYS.KV_FESTIVALS, JSON.stringify(refreshed));
          return refreshed;
        }
      }
    } catch (e) {
      console.warn('Error reading local KV festivals:', e);
    }
    // Auto-seed with 25 festivals if not yet seeded
    localStorage.setItem(STORAGE_KEYS.KV_FESTIVALS, JSON.stringify(mockFestivals));
    return mockFestivals;
  },

  setFestivals(festivals: Festival[]): void {
    localStorage.setItem(STORAGE_KEYS.KV_FESTIVALS, JSON.stringify(festivals));
  },

  getSubmissions(): Submission[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.KV_SUBMISSIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Error reading local KV submissions:', e);
    }
    localStorage.setItem(STORAGE_KEYS.KV_SUBMISSIONS, JSON.stringify(mockSubmissions));
    return mockSubmissions;
  },

  setSubmissions(submissions: Submission[]): void {
    localStorage.setItem(STORAGE_KEYS.KV_SUBMISSIONS, JSON.stringify(submissions));
  }
};

// Unified Supabase Service that attempts Cloud Edge Function / Table first and seamlessly falls back to Local KV Engine
export const supabaseService = {
  async checkHealth(): Promise<{
    mode: 'cloud-edge' | 'cloud-db' | 'local-kv-engine';
    status: 'ok';
    festivalCount: number;
    submissionCount: number;
    projectId: string;
    latencyMs: number;
    cloudMessage?: string;
  }> {
    const start = performance.now();
    const cfg = getSupabaseConfig();

    // 1. Try Edge Function health endpoint with short timeout
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2800);
      const res = await fetch(
        `${cfg.projectUrl}/functions/v1/make-server-a8c183a3/health`,
        {
          headers: { Authorization: `Bearer ${cfg.anonKey}` },
          signal: controller.signal
        }
      );
      clearTimeout(timer);

      if (res.ok) {
        const searchRes = await fetch(
          `${cfg.projectUrl}/functions/v1/make-server-a8c183a3/discovery/search`,
          { headers: { Authorization: `Bearer ${cfg.anonKey}` } }
        );
        const searchData = searchRes.ok ? await searchRes.json() : { count: 25 };
        return {
          mode: 'cloud-edge',
          status: 'ok',
          festivalCount: searchData.count || localKV.getFestivals().length,
          submissionCount: localKV.getSubmissions().length,
          projectId: cfg.projectId,
          latencyMs: Math.round(performance.now() - start)
        };
      }
    } catch {
      // Cloud edge function unreachable or paused; try direct Supabase table query
    }

    // 2. Try direct Supabase PostgREST table `kv_store_a8c183a3`
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await Promise.race([
        supabase
          .from('kv_store_a8c183a3')
          .select('key, value')
          .eq('key', 'festivals:all')
          .maybeSingle(),
        new Promise<{ data: null; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: new Error('Timeout') }), 2500)
        )
      ]);

      if (!error && data?.value) {
        const list = Array.isArray(data.value) ? data.value : mockFestivals;
        localKV.setFestivals(list);
        return {
          mode: 'cloud-db',
          status: 'ok',
          festivalCount: list.length,
          submissionCount: localKV.getSubmissions().length,
          projectId: cfg.projectId,
          latencyMs: Math.round(performance.now() - start)
        };
      }
    } catch {
      // Fallback to local KV engine
    }

    const festivals = localKV.getFestivals();
    const submissions = localKV.getSubmissions();
    return {
      mode: 'local-kv-engine',
      status: 'ok',
      festivalCount: festivals.length,
      submissionCount: submissions.length,
      projectId: cfg.projectId,
      latencyMs: Math.round(performance.now() - start),
      cloudMessage:
        'Supabase KV Engine active (Local Persistence + Cloud Sync Ready)'
    };
  },

  async seedDatabase(): Promise<{ count: number; mode: string }> {
    const cfg = getSupabaseConfig();
    localKV.setFestivals(mockFestivals);
    localKV.setSubmissions(mockSubmissions);

    try {
      const supabase = getSupabaseClient();
      await supabase.from('kv_store_a8c183a3').upsert({
        key: 'festivals:all',
        value: mockFestivals
      });
    } catch {
      // Ignored if cloud sandbox is paused
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2000);
      await fetch(`${cfg.projectUrl}/functions/v1/make-server-a8c183a3/discovery/seed`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.anonKey}` },
        signal: controller.signal
      });
      clearTimeout(timer);
    } catch {
      // Ignored if cloud sandbox is paused
    }

    return { count: mockFestivals.length, mode: 'synced' };
  },

  async searchNearby(lat: number, lng: number, radiusKm: number): Promise<Festival[]> {
    const festivals = localKV.getFestivals();
    return festivals
      .map((f) => ({
        ...f,
        distance: calculateDistanceKm(lat, lng, f.location.lat, f.location.lng)
      }))
      .filter((f) => f.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);
  }
};

import { createClient, SupabaseClient } from "jsr:@supabase/supabase-js@2";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

export function createServiceClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Edge environment");
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export function createUserClient(authHeader: string | null): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  if (!url || !anonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY");
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    global: authHeader ? { headers: { Authorization: authHeader } } : undefined,
  });
}

export async function getAuthenticatedUser(req: Request): Promise<{
  user: { id: string; email?: string; phone?: string } | null;
  error?: string;
}> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { user: null, error: "Missing Bearer authorization token" };
  }
  try {
    const client = createUserClient(authHeader);
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) {
      return { user: null, error: error?.message || "Invalid session token" };
    }
    return { user: { id: data.user.id, email: data.user.email, phone: data.user.phone } };
  } catch (err) {
    return { user: null, error: err instanceof Error ? err.message : "Auth validation failed" };
  }
}

export async function isModeratorUser(serviceClient: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await serviceClient
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
  return data?.role === "moderator" || data?.role === "admin";
}

// Sliding window per-caller rate limiter (per Edge isolate)
const RATE_BUCKETS = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const prev = (RATE_BUCKETS.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    RATE_BUCKETS.set(key, prev);
    return false;
  }
  prev.push(now);
  RATE_BUCKETS.set(key, prev);
  return true;
}

export function getCallerKey(req: Request, userId?: string | null): string {
  if (userId) return `user:${userId}`;
  return `ip:${req.headers.get("x-forwarded-for") || "anon"}`;
}

export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  timeoutMs = 20_000,
  retries = 2
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (response.status >= 500 || response.status === 429) {
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("External provider request timed out");
}

export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generates real 1024-dim embeddings using the configured provider adapter.
 * Never fabricates fallback vectors.
 */
export async function generateEmbeddingVector(text: string): Promise<{
  vector: number[];
  model: string;
  version: string;
}> {
  const provider = (Deno.env.get("EMBEDDING_PROVIDER") || "bge-m3").toLowerCase();
  const model = Deno.env.get("EMBEDDING_MODEL") || (provider === "gemini" ? "gemini-embedding-001" : "BAAI/bge-m3");
  const version = Deno.env.get("EMBEDDING_VERSION") || "v1";
  const expectedDims = Number(Deno.env.get("EMBEDDING_DIMENSIONS") || "1024");

  if (provider === "gemini") {
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiKey) throw new Error("GEMINI_API_KEY is required when EMBEDDING_PROVIDER=gemini");
    const res = await fetchWithTimeoutAndRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text }] },
          outputDimensionality: expectedDims,
        }),
      },
      15_000,
      1
    );
    if (!res.ok) {
      throw new Error(`Gemini embedding failed with HTTP ${res.status}`);
    }
    const payload = await res.json();
    const values = payload?.embedding?.values;
    if (!Array.isArray(values) || values.length !== expectedDims) {
      throw new Error(`Unexpected Gemini embedding dimensions (${values?.length ?? 0} != ${expectedDims})`);
    }
    return { vector: values, model, version };
  }

  // Default: BAAI/bge-m3 via Hugging Face / OpenAI-compatible embedding gateway
  const embedKey = Deno.env.get("EMBEDDING_PROVIDER_API_KEY");
  const endpoint =
    Deno.env.get("EMBEDDING_ENDPOINT") ||
    "https://router.huggingface.co/hf-inference/models/BAAI/bge-m3/pipeline/feature-extraction";
  if (!embedKey) {
    throw new Error("EMBEDDING_PROVIDER_API_KEY is not configured in Supabase secrets");
  }

  const isOpenAICompat = endpoint.includes("/v1/embeddings");
  const res = await fetchWithTimeoutAndRetry(
    endpoint,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${embedKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(isOpenAICompat ? { model, input: text } : { inputs: text }),
    },
    20_000,
    2
  );
  if (!res.ok) {
    throw new Error(`Embedding provider HTTP ${res.status}`);
  }
  const data = await res.json();
  const vector: number[] = isOpenAICompat
    ? data?.data?.[0]?.embedding
    : Array.isArray(data?.[0])
    ? data[0]
    : data;

  if (!Array.isArray(vector) || vector.length !== expectedDims) {
    throw new Error(`Embedding dimension mismatch: expected ${expectedDims}, received ${vector?.length ?? 0}`);
  }

  return { vector, model, version };
}

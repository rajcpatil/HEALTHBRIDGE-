import dotenv from "dotenv";

dotenv.config();

const rawUrl = (process.env.SUPABASE_URL || "").trim();
let normalizedSupabaseUrl = rawUrl;
try {
  if (rawUrl) normalizedSupabaseUrl = new URL(rawUrl).origin;
} catch {
  /* keep rawUrl if invalid */
}

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:8080",
  "https://healthbridge-zahp.vercel.app",
];

const configuredCorsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((s) => s.trim().replace(/^['"]|['"]$/g, "").replace(/\/+$/, ""))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigins: Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configuredCorsOrigins])),
  supabaseUrl: normalizedSupabaseUrl,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  staleThresholdMinutes: Number(process.env.STALE_THRESHOLD_MINUTES || 30),
  geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
  geminiModel: (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
};

export function isSupabaseConfigured() {
  return Boolean(
    env.supabaseUrl &&
      env.supabaseAnonKey &&
      !env.supabaseUrl.includes("your-project-ref"),
  );
}

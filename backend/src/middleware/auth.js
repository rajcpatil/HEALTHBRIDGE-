import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { fail } from "../utils/response.js";

export function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  return header.slice(7).trim() || null;
}

export async function requireAuth(req, res, next) {
  if (!isSupabaseConfigured() || !supabasePublic) {
    return fail(
      res,
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.",
      503,
    );
  }
  const token = extractBearerToken(req);
  if (!token) {
    return fail(res, "Authentication required. Missing Bearer token.", 401);
  }

  const { data: authData, error: authErr } = await supabasePublic.auth.getUser(token);
  if (authErr || !authData?.user) {
    return fail(res, "Invalid or expired authentication session.", 401);
  }

  const db = supabaseAdmin || supabasePublic;
  const { data: profile } = await db
    .from("users")
    .select("id, full_name, email, phone_number, role, preferred_language, hospital_id, staff_permissions")
    .eq("id", authData.user.id)
    .maybeSingle();

  req.user = {
    id: authData.user.id,
    email: authData.user.email,
    token,
    role: profile?.role || authData.user.user_metadata?.role || "Patient",
    hospital_id: profile?.hospital_id || null,
    staff_permissions: profile?.staff_permissions || [],
    profile: profile || null,
  };
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, "Authentication required.", 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      return fail(res, `Forbidden: requires one of [${allowedRoles.join(", ")}].`, 403);
    }
    return next();
  };
}

export function requireHospitalScope(paramName = "hospitalId", requiredPermission = null) {
  return (req, res, next) => {
    if (!req.user) return fail(res, "Authentication required.", 401);
    if (req.user.role === "Platform Administrator") return next();
    if (!["Hospital Administrator", "Hospital Staff"].includes(req.user.role)) {
      return fail(res, "Forbidden: hospital role required.", 403);
    }
    const targetHospitalId = req.params[paramName] || req.body?.hospital_id;
    if (targetHospitalId && req.user.hospital_id && req.user.hospital_id !== targetHospitalId) {
      return fail(res, "Forbidden: cannot modify another hospital's records.", 403);
    }
    if (
      req.user.role === "Hospital Staff" &&
      requiredPermission &&
      !req.user.staff_permissions.includes(requiredPermission)
    ) {
      return fail(res, `Forbidden: missing staff permission "${requiredPermission}".`, 403);
    }
    return next();
  };
}

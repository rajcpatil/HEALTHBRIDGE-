import { supabaseAdmin, supabasePublic, createUserClient } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { fail, ok } from "../utils/response.js";

function ensureSupabase(res) {
  if (!isSupabaseConfigured() || !supabasePublic) {
    fail(
      res,
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env.",
      503,
    );
    return false;
  }
  return true;
}

export async function register(req, res) {
  if (!ensureSupabase(res)) return;
  const { email, password, full_name, phone_number, role, preferred_language, hospital_id } =
    req.body;

  // Prevent self-registration as Platform Administrator without existing admin provisioning
  const safeRole = role === "Platform Administrator" ? "Patient" : role;

  const { data, error } = await supabasePublic.auth.signUp({
    email,
    password,
    options: { data: { full_name, role: safeRole } },
  });

  if (error) {
    return fail(res, error.message, 400);
  }

  if (data.user && supabaseAdmin) {
    await supabaseAdmin.from("users").upsert({
      id: data.user.id,
      full_name,
      email,
      phone_number: phone_number || null,
      role: safeRole,
      preferred_language,
      hospital_id: hospital_id || null,
    });
  }

  return ok(
    res,
    {
      user: data.user,
      session: data.session,
      role: safeRole,
    },
    201,
  );
}

export async function login(req, res) {
  if (!ensureSupabase(res)) return;
  const { email, password } = req.body;

  const { data, error } = await supabasePublic.auth.signInWithPassword({ email, password });
  if (error) {
    return fail(res, error.message, 401);
  }

  const db = supabaseAdmin || supabasePublic;
  const { data: profile } = await db
    .from("users")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  return ok(res, {
    user: profile || data.user,
    session: data.session,
  });
}

export async function logout(req, res) {
  if (!ensureSupabase(res)) return;
  const client = createUserClient(req.user?.token);
  if (client) {
    await client.auth.signOut();
  }
  return ok(res, { logged_out: true });
}

export async function me(req, res) {
  return ok(res, {
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
    hospital_id: req.user.hospital_id,
    profile: req.user.profile,
  });
}

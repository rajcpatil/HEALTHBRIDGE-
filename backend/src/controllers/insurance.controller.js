import { supabaseAdmin, supabasePublic } from "../config/supabase.js";
import { isSupabaseConfigured } from "../config/env.js";
import { fail, ok } from "../utils/response.js";

function db() {
  return supabaseAdmin || supabasePublic;
}

function mapVerificationNote(row) {
  return {
    ...row,
    coverage_status_note:
      row.acceptance_status === "not_accepted"
        ? "Hospital does not accept this insurer."
        : "Hospital accepts insurer. Specific policy coverage and patient pre-authorization are NOT confirmed until verified directly with the hospital desk/insurer.",
    policy_confirmed: false,
    preauth_confirmed: false,
  };
}

export async function listProviders(_req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { data, error } = await db()
    .from("insurance_providers")
    .select("*")
    .order("provider_name");

  if (error) return fail(res, error.message, 500);
  return ok(res, data || []);
}

export async function listHospitalsByInsurance(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const providerQuery = String(req.query.provider || "").trim().toLowerCase();

  const { data, error } = await db()
    .from("hospital_insurance")
    .select(
      `
      *,
      insurance_providers (id, provider_name, provider_logo, contact_information),
      hospitals!inner (id, hospital_name, address, city, verification_status, contact_number)
    `,
    )
    .eq("hospitals.verification_status", "verified");

  if (error) return fail(res, error.message, 500);

  const filtered = (data || [])
    .filter((row) =>
      providerQuery
        ? row.insurance_providers?.provider_name?.toLowerCase().includes(providerQuery)
        : true,
    )
    .map(mapVerificationNote);

  return ok(res, filtered);
}

export async function getHospitalInsurance(req, res) {
  if (!isSupabaseConfigured()) return fail(res, "Supabase is not configured.", 503);
  const { hospitalId } = req.params;

  const { data, error } = await db()
    .from("hospital_insurance")
    .select("*, insurance_providers (id, provider_name, provider_logo, contact_information)")
    .eq("hospital_id", hospitalId);

  if (error) return fail(res, error.message, 500);
  return ok(res, (data || []).map(mapVerificationNote));
}
